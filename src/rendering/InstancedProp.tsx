import { useLayoutEffect, useRef } from "react";
import { Color, Euler, Object3D, type BufferGeometry, type InstancedMesh, type Material } from "three";

const dummy = new Object3D();
const tint = new Color();

export interface PropInstance {
  position: [number, number, number];
  /**
   * A bare number is a turn about Y, which is all most props need. A triple is
   * an XYZ-order Euler, the same as a mesh's `rotation` prop. Pass a three
   * `Euler` when the order matters — folding a parent group's turn into an
   * instance can leave a rotation that only composes correctly in another order,
   * and an `Euler` carries its own.
   */
  rotation?: [number, number, number] | number | Euler;
  scale?: [number, number, number] | number;
  /**
   * Multiplied into the material's colour, so a material left white renders
   * exactly this. Pass it on every instance or none: three.js allocates the
   * colour attribute the first time anything asks for it, and the instances that
   * never did would come out black.
   */
  color?: string;
}

/**
 * One draw call for a prop that repeats.
 *
 * A platform's perimeter bank is 30-odd mounds, a bunting string is a dozen
 * flags, a woodpile is nine logs. Written as separate meshes each one is its own
 * object, its own geometry and — before the shared cache — its own material and
 * shader. Written as instances they are one of each.
 *
 * Only for repeats that move together. Anything animated on its own clock — a
 * crate rising a fraction of a second after its neighbour, an ember lifting off
 * a brazier — has to stay a mesh of its own, since instances share one transform
 * hierarchy and would all have to rise at once.
 */
export function InstancedProp({
  geometry,
  material,
  instances,
  castShadow = false,
  receiveShadow = false,
}: {
  geometry: BufferGeometry;
  material: Material;
  instances: readonly PropInstance[];
  castShadow?: boolean;
  receiveShadow?: boolean;
}) {
  const mesh = useRef<InstancedMesh>(null);

  // A layout effect, so the matrices are written before anything is drawn — an
  // instanced mesh left at its identity matrices piles every instance onto the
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
      if (instance.color !== undefined) target.setColorAt(index, tint.set(instance.color));
    });
    target.instanceMatrix.needsUpdate = true;
    if (target.instanceColor) target.instanceColor.needsUpdate = true;
    // Culling tests an instanced mesh against a sphere it works out from the
    // instance matrices, and caches it. Recompute it here or a prop whose
    // instances changed keeps the bounds of the ones it used to have.
    target.computeBoundingSphere();
  }, [instances]);

  return (
    <instancedMesh
      ref={mesh}
      args={[geometry, material, instances.length]}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    />
  );
}
