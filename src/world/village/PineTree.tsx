import { useMemo } from "react";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { Euler } from "three";
import type { Vec3 } from "../../game/types";
import { InstancedProp, type PropInstance } from "../../rendering/InstancedProp";
import { shapes, surfaces } from "../../rendering/sharedSurfaces";

const LAYERS = [
  { y: 1.35, radius: 1.08, height: 1.48 },
  { y: 1.93, radius: 0.93, height: 1.46 },
  { y: 2.48, radius: 0.73, height: 1.36 },
  { y: 2.96, radius: 0.52, height: 1.2 },
] as const;

/**
 * A village pine: a trunk, four tiers of needles with snow clumped on them, and
 * a cap of snow on top.
 *
 * The tiers, the snow clumps and the under-cones each repeat four to eight times
 * per tree and never move relative to it, so each set is one instanced mesh —
 * nineteen meshes a tree becomes six. Each tier used to sit in a group turned
 * about the trunk, which for a turn about Y is the same as turning the instance
 * where it stands and swinging its offset round with it.
 */
export function PineTree({ position, scale = 1 }: { position: Vec3; scale?: number }) {
  const phase = Math.abs(position[0] * 1.73 + position[2] * 2.19) % 1;

  const { needles, clumps, skirts } = useMemo(() => {
    const needles: PropInstance[] = [];
    const clumps: PropInstance[] = [];
    const skirts: PropInstance[] = [];

    LAYERS.forEach((layer, index) => {
      const twist = phase * 2.4 + index * 0.77;

      // A tier sat at (0, layer.y, 0) inside a group turned about Y, so the turn
      // leaves the offset where it was and only the tier's own tilt has to be
      // composed with it: the group's yaw first, then the tilt. That is `YXZ`
      // order, not the default `XYZ` — the other way round tilts the tier along
      // a different bearing.
      needles.push({
        position: [0, layer.y, 0],
        rotation: new Euler(0.02 * (index % 2 ? -1 : 1), twist, 0, "YXZ"),
        scale: [layer.radius, layer.height, layer.radius],
        color: index % 2 ? "#2b6353" : "#1f4f43",
      });

      [-1, 1].forEach((clump, clumpIndex) => {
        // A clump sat at bearing `twist + clump * 1.85` *inside* the tier group,
        // which was itself turned by `twist`. Turning the offset out into the
        // tree's frame subtracts that turn again, so the twist cancels and the
        // clumps sit at a fixed bearing either side of the tier — which is what
        // they always did. Leaving the offset as written would swing them round
        // the tree and turn them broadside on.
        const bearing = clump * 1.85;
        const distance = layer.radius * (0.4 + clumpIndex * 0.1);
        clumps.push({
          position: [
            Math.cos(bearing) * distance,
            layer.y + layer.height * (0.13 + clumpIndex * 0.035),
            Math.sin(bearing) * distance,
          ],
          rotation: [0, clump * (0.2 - 1.85), clump * 0.06],
          scale: [layer.radius * 0.5, 0.105 + index * 0.012, layer.radius * 0.34],
          color: clumpIndex === 1 ? "#f0f5fa" : "#e4ecf4",
        });
      });

      skirts.push({
        position: [0, layer.y - layer.height * 0.22, 0],
        rotation: twist + twist * -0.6,
        scale: [layer.radius * 0.72, layer.height * 0.68, layer.radius * 0.72],
      });
    });

    return { needles, clumps, skirts };
  }, [phase]);

  return (
    <RigidBody type="fixed" colliders={false} position={[...position]}>
      <CuboidCollider args={[0.38 * scale, 1.3 * scale, 0.38 * scale]} position={[0, 1.3 * scale, 0]} />
      <group scale={scale} rotation={[phase * 0.018, phase * Math.PI * 0.45, (phase - 0.5) * 0.035]}>
        <mesh
          position={[0, 0.78, 0]}
          castShadow
          receiveShadow
          geometry={shapes.cylinder(0.2, 0.31, 1.56, 8)}
          material={surfaces.standard({ color: "#684835", roughness: 1 })}
        />
        <mesh
          position={[0, 0.28, 0]}
          scale={[1.22, 0.34, 1.05]}
          castShadow
          receiveShadow
          geometry={shapes.dodecahedron(0.42, 0)}
          material={surfaces.standard({ color: "#e6edf4", roughness: 1 })}
        />

        <InstancedProp
          geometry={shapes.cone(1, 1, 9)}
          material={surfaces.standard({ roughness: 0.96 })}
          instances={needles}
          castShadow
          receiveShadow
        />
        <InstancedProp
          geometry={shapes.sphere(1, 12, 7)}
          material={surfaces.standard({ roughness: 0.98 })}
          instances={clumps}
          castShadow
          receiveShadow
        />
        <InstancedProp
          geometry={shapes.cone(1, 1, 8)}
          material={surfaces.standard({ color: "#39795f", roughness: 0.97 })}
          instances={skirts}
          castShadow
        />

        <mesh
          position={[0, 3.68, 0]}
          scale={[0.38, 0.22, 0.38]}
          castShadow
          geometry={shapes.dodecahedron(0.65, 1)}
          material={surfaces.standard({ color: "#ebf1f7", roughness: 1 })}
        />
      </group>
    </RigidBody>
  );
}
