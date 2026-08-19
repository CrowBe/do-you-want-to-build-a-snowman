import { useLayoutEffect, useRef } from "react";
import { Color, Euler, Object3D, Quaternion, type BufferGeometry, type InstancedMesh } from "three";
import { surfaces, type StandardSurface } from "./surfaces";

const dummy = new Object3D();
const tint = new Color();

export interface PropInstance {
  position: [number, number, number];
  /**
   * A bare number is a turn about Y, which is all most props need. A triple is
   * an XYZ-order Euler, the same as a mesh's `rotation` prop. Pass a three
   * `Euler` when the order matters — folding a parent group's turn into a repeat
   * can leave a rotation that only composes correctly in another order, and an
   * `Euler` carries its own.
   */
  rotation?: [number, number, number] | number | Euler;
  scale?: [number, number, number] | number;
  /** Left unsaid, the prop's surface colour is used. */
  color?: string;
}

/**
 * A prop that repeats and moves as one: a platform's perimeter bank of thirty-odd
 * mounds, a bunting string of a dozen flags, a woodpile of nine logs, the
 * fifty-eight ridges on the horizon.
 *
 * Only for repeats that move together. Anything animated on its own clock — a
 * crate rising a fraction of a second after its neighbour, an ember lifting off a
 * brazier — has to be its own mesh, since a batch shares one transform and would
 * all have to rise at once.
 *
 * ---
 *
 * **How it draws, and why it is not instanced.**
 *
 * An `InstancedMesh` is the obvious way to draw this, and it is what
 * `DistantTreeline` and `SnowDrifts` do. Measured, it made things worse: every
 * new instanced mesh carries a one-off cost when it is first drawn, and a reveal
 * is exactly the frame where a place's worth of them are first drawn. Four
 * configurations, two runs each, worst reveal frame on the software rasteriser:
 *
 * | | village → all five instanced meshes | glade reveal | Starfall reveal |
 * | --- | --- | --- | --- |
 * | Before any of this | 8 → 18 | 3,650 ms | 3,509 ms |
 * | Every repeat instanced | 64 → 116 | 10,922 ms | 5,462 ms |
 * | Only repeats of 12 or more | 13 → 29 | 3,976 ms | 4,821 ms |
 * | None instanced | 8 → 18 | 3,133 ms | 3,086 ms |
 *
 * The cost tracks the *number* of instanced meshes, not how many repeats they
 * hold, and idle frame time came out the same either way — so on this rasteriser
 * instancing is a straight loss, and the strategy below is set accordingly.
 *
 * That is very likely a software-rasteriser artefact: the draw calls a batch
 * saves are nearly free on SwiftShader and are not on a real GPU, and pipeline
 * and buffer creation is the reverse. Flipping `STRATEGY` turns batching back on
 * everywhere at once, which is the point of it being one word in one file —
 * whoever re-measures on real hardware should try it. It is also worth trying
 * *after* mounting a place during the friend's walk (see *Known limits* in
 * [docs/performance.md](../../docs/performance.md)): a place that mounts while
 * the friend is still walking pays this cost off the reveal frame entirely,
 * which would make the trade look completely different.
 */
const STRATEGY: "instanced" | "meshes" = "meshes";

export function RepeatedProp({
  geometry,
  surface,
  instances,
  castShadow = false,
  receiveShadow = false,
}: {
  geometry: BufferGeometry;
  /**
   * The surface every repeat shares, as parameters rather than a material, so
   * either strategy can build what it needs: instancing wants one material with
   * the colour multiplied in per instance, separate meshes want one material per
   * distinct colour. Either way the materials come from the shared cache.
   */
  surface: StandardSurface;
  instances: readonly PropInstance[];
  castShadow?: boolean;
  receiveShadow?: boolean;
}) {
  const mesh = useRef<InstancedMesh>(null);

  // A layout effect, so the matrices are written before anything is drawn — an
  // instanced mesh left at its identity matrices piles every repeat onto the
  // origin at unit size for a frame.
  useLayoutEffect(() => {
    const target = mesh.current;
    if (!target) return;
    instances.forEach((instance, index) => {
      dummy.position.set(...instance.position);
      if (typeof instance.rotation === "number") dummy.rotation.set(0, instance.rotation, 0);
      else if (instance.rotation instanceof Euler) dummy.rotation.copy(instance.rotation);
      else dummy.rotation.set(...(instance.rotation ?? [0, 0, 0]));
      if (typeof instance.scale === "number") dummy.scale.setScalar(instance.scale);
      else dummy.scale.set(...(instance.scale ?? [1, 1, 1]));
      dummy.updateMatrix();
      target.setMatrixAt(index, dummy.matrix);
      // Multiplied into a white material, so this comes out as exactly the colour
      // a separate mesh would have been given.
      if (instance.color !== undefined) target.setColorAt(index, tint.set(instance.color));
    });
    target.instanceMatrix.needsUpdate = true;
    if (target.instanceColor) target.instanceColor.needsUpdate = true;
    // Culling tests an instanced mesh against a sphere it works out from the
    // matrices, and caches it. Recompute it here or a prop whose repeats changed
    // keeps the bounds of the ones it used to have.
    target.computeBoundingSphere();
  }, [instances]);

  if (STRATEGY === "instanced") {
    return (
      <instancedMesh
        ref={mesh}
        args={[geometry, surfaces.standard(surface), instances.length]}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      />
    );
  }

  return (
    <group>
      {instances.map((instance, index) => (
        <mesh
          key={index}
          position={instance.position}
          rotation={eulerOf(instance.rotation)}
          scale={instance.scale ?? 1}
          geometry={geometry}
          material={surfaces.standard(instance.color === undefined ? surface : { ...surface, color: instance.color })}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        />
      ))}
    </group>
  );
}

const scratchTurn = new Quaternion();
const scratchEuler = new Euler();

/**
 * A mesh's `rotation` prop is read back in XYZ order, so an `Euler` written in
 * another order has to be re-expressed rather than handed over component by
 * component — otherwise the prop lands on a different bearing than it was given.
 */
function eulerOf(rotation: PropInstance["rotation"]): [number, number, number] {
  if (rotation === undefined) return [0, 0, 0];
  if (typeof rotation === "number") return [0, rotation, 0];
  if (rotation instanceof Euler) {
    if (rotation.order === "XYZ") return [rotation.x, rotation.y, rotation.z];
    scratchTurn.setFromEuler(rotation);
    scratchEuler.setFromQuaternion(scratchTurn, "XYZ");
    return [scratchEuler.x, scratchEuler.y, scratchEuler.z];
  }
  return rotation;
}
