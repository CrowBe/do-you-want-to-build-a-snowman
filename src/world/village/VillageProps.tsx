import { useMemo } from "react";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import type { Vec3 } from "../../game/types";
import { InstancedProp, type PropInstance } from "../../rendering/InstancedProp";
import { shapes, surfaces } from "../../rendering/sharedSurfaces";
import { Firewood } from "./segmentKit";

/**
 * Small hand-placed props. Both reference frames get much of their village
 * character from rustic timber at ground level — fences, barrels and firewood
 * around the cottages — which also breaks up the large empty snow fields
 * between buildings.
 */

/** Post-and-rail fence with snow settled on every post. */
export function Fence({
  position,
  rotation = 0,
  length = 3.2,
  posts = 4,
}: {
  position: Vec3;
  rotation?: number;
  length?: number;
  posts?: number;
}) {
  const spacing = length / (posts - 1);

  /**
   * Each post leans a little, and it leans about its foot rather than its
   * middle: it used to sit inside a group turned at ground level. An instance
   * carries its own transform with no group to pivot around, so the lean has to
   * be applied to the offset by hand — otherwise every post shifts sideways by a
   * centimetre and the row stops standing on the line its collider guards.
   */
  const { timbers, caps } = useMemo(() => {
    const lean = (index: number) => ((index * 37) % 7) * 0.008 - 0.024;
    const stand = (index: number, height: number): [number, number, number] => [
      -length / 2 + index * spacing - height * Math.sin(lean(index)),
      height * Math.cos(lean(index)),
      0,
    ];
    return {
      timbers: Array.from({ length: posts }, (_, index): PropInstance => ({
        position: stand(index, 0.44),
        rotation: [0, 0, lean(index)],
        color: index % 2 ? "#7d5b40" : "#8a6547",
      })),
      caps: Array.from({ length: posts }, (_, index): PropInstance => ({
        position: stand(index, 0.9),
        rotation: [0, 0, lean(index)],
        scale: [1.5, 0.7, 1.5],
      })),
    };
  }, [length, posts, spacing]);

  return (
    <RigidBody type="fixed" colliders={false} position={[...position]} rotation={[0, rotation, 0]}>
      <CuboidCollider args={[length / 2, 0.5, 0.1]} position={[0, 0.5, 0]} />
      <InstancedProp
        geometry={shapes.box(0.12, 0.88, 0.12)}
        material={surfaces.standard({ roughness: 0.96 })}
        instances={timbers}
        castShadow
        receiveShadow
      />
      <InstancedProp
        geometry={shapes.sphere(0.075, 9, 6)}
        material={surfaces.standard({ color: "#eef4f9", roughness: 1 })}
        instances={caps}
        castShadow
      />
      {[0.32, 0.66].map((y) => (
        <group key={y}>
          <mesh
            position={[0, y, 0]}
            rotation={[0, 0, Math.PI / 2]}
            castShadow
            receiveShadow
            geometry={shapes.cylinder(0.045, 0.045, length, 6)}
            material={surfaces.standard({ color: "#8f6a4b", roughness: 0.98 })}
          />
          {/* Thin ridge of snow lying along the top of each rail. */}
          <mesh
            position={[0, y + 0.05, 0]}
            rotation={[0, 0, Math.PI / 2]}
            scale={[0.55, 1, 1.1]}
            geometry={shapes.cylinder(0.045, 0.045, length * 0.98, 6)}
            material={surfaces.standard({ color: "#eaf1f7", roughness: 1 })}
          />
        </group>
      ))}
    </RigidBody>
  );
}

/** Snow-topped barrel. */
export function Barrel({ position, rotation = 0, scale = 1 }: { position: Vec3; rotation?: number; scale?: number }) {
  return (
    <group position={[...position]} rotation={[0, rotation, 0]} scale={scale}>
      <mesh
        position={[0, 0.33, 0]}
        castShadow
        receiveShadow
        geometry={shapes.cylinder(0.26, 0.23, 0.66, 12)}
        material={surfaces.standard({ color: "#8b6244", roughness: 0.94 })}
      />
      {[0.14, 0.52].map((y) => (
        <mesh
          key={y}
          position={[0, y, 0]}
          castShadow
          geometry={shapes.cylinder(0.272, 0.262, 0.06, 12)}
          material={surfaces.standard({ color: "#5d4a3c", metalness: 0.25, roughness: 0.66 })}
        />
      ))}
      <mesh
        position={[0, 0.68, 0]}
        scale={[1, 0.42, 1]}
        castShadow
        geometry={shapes.sphere(0.27, 14, 8)}
        material={surfaces.standard({ color: "#eef4f9", roughness: 1 })}
      />
    </group>
  );
}

/** Stacked firewood with a snow cap over the top row. */
export function LogPile({ position, rotation = 0 }: { position: Vec3; rotation?: number }) {
  return (
    <group position={[...position]} rotation={[0, rotation, 0]}>
      <Firewood snow />
    </group>
  );
}
