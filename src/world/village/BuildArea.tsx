import { goBuild } from "../../player/adventure";
import { useMemo } from "react";
import { BUILD_SITE_POSITION } from "../../game/constants";
import { RepeatedProp, shapes, surfaces } from "../../engine";
import type { PropInstance } from "../../engine";

/**
 * The build circle, modelled on the reference frames: a shallow bank of packed
 * snow ringed by a low stone kerb, rather than the flat tinted disc it was.
 *
 * Thirty-four kerb stones, thirty-four snow caps and six markers, none of which
 * ever move: three instanced meshes instead of seventy-four.
 */
const KERB = Array.from({ length: 34 }, (_, index) => {
  const angle = (index / 34) * Math.PI * 2;
  return {
    angle,
    position: [Math.cos(angle) * 2.06, 0.09 + (index % 3) * 0.018, Math.sin(angle) * 2.06] as [number, number, number],
    scale: [0.21 + (index % 4) * 0.022, 0.13 + (index % 3) * 0.016, 0.17 + (index % 2) * 0.02] as [number, number, number],
    color: index % 3 === 0 ? "#a8a396" : index % 3 === 1 ? "#bcb3a0" : "#9ba49f",
  };
});

export function BuildArea() {
  const stones = useMemo<PropInstance[]>(
    () => KERB.map((stone, index) => ({
      position: stone.position,
      rotation: [0.06, -stone.angle + index * 0.21, (index % 2 ? 1 : -1) * 0.07],
      scale: stone.scale,
      color: stone.color,
    })),
    [],
  );
  const caps = useMemo<PropInstance[]>(
    () => KERB.map((stone) => ({
      position: [stone.position[0], stone.position[1] + stone.scale[1] * 0.85, stone.position[2]],
      rotation: -stone.angle,
      scale: [stone.scale[0] * 0.92, 0.035, stone.scale[2] * 0.98],
    })),
    [],
  );
  /** Coloured markers, as in the reference build circle. */
  const markers = useMemo<PropInstance[]>(
    () => [0, 1, 2, 3, 4, 5].map((index) => {
      const angle = (index / 6) * Math.PI * 2 + 0.3;
      return {
        position: [Math.cos(angle) * 1.6, 0.11, Math.sin(angle) * 1.6],
        rotation: angle,
        color: index % 3 === 0 ? "#d94b5f" : index % 3 === 1 ? "#f3b84b" : "#5aa9c4",
      };
    }),
    [],
  );

  return (
    <group position={[...BUILD_SITE_POSITION]}>
      <mesh geometry={shapes.circle(2.15, 32)} material={surfaces.basic({transparent:true,opacity:0,depthWrite:false})} position={[0,0.15,0]} rotation={[-Math.PI/2,0,0]} onClick={e => { if (e.delta <= 14) { e.stopPropagation(); goBuild(); } }} />
      {/* Shallow mound of trodden snow inside the ring. */}
      <mesh
        position={[0, -0.36, 0]}
        scale={[2.05, 0.46, 2.05]}
        receiveShadow
        geometry={shapes.sphere(1, 40, 20)}
        material={surfaces.standard({ color: "#e9f0f6", roughness: 0.97 })}
      />

      <RepeatedProp
        geometry={shapes.dodecahedron(1, 0)}
        surface={{ roughness: 1 }}
        instances={stones}
        castShadow
        receiveShadow
      />
      {/* Snow settled on top of the kerb. */}
      <RepeatedProp
        geometry={shapes.sphere(1, 10, 6)}
        surface={{ color: "#f0f5fa", roughness: 1 }}
        instances={caps}
        castShadow
      />
      <RepeatedProp
        geometry={shapes.cylinder(0.14, 0.16, 0.22, 12)}
        surface={{ roughness: 0.62 }}
        instances={markers}
        castShadow
      />

      <group position={[-1.95, 0, -1.5]} rotation={[0, 0.3, 0]}>
        <mesh
          position={[0, 0.62, 0]}
          castShadow
          geometry={shapes.cylinder(0.055, 0.085, 1.25, 8)}
          material={surfaces.standard({ color: "#765037", roughness: 0.96 })}
        />
        <mesh
          position={[0.58, 1.13, 0]}
          castShadow
          geometry={shapes.box(1.25, 0.55, 0.09)}
          material={surfaces.standard({ color: "#f4ddaf", roughness: 0.9 })}
        />
        <mesh
          position={[0.58, 1.13, 0.05]}
          geometry={shapes.box(0.88, 0.065, 0.035)}
          material={surfaces.standard({ color: "#4e91c8" })}
        />
        <mesh
          position={[0.58, 1.43, 0]}
          scale={[1.32, 0.2, 1.05]}
          castShadow
          geometry={shapes.sphere(0.5, 12, 8)}
          material={surfaces.standard({ color: "#f0f5fa", roughness: 1 })}
        />
        <mesh
          position={[0, 1.28, 0]}
          scale={[1.2, 0.3, 1.2]}
          castShadow
          geometry={shapes.sphere(0.09, 8, 6)}
          material={surfaces.standard({ color: "#eef4f9", roughness: 1 })}
        />
      </group>
    </group>
  );
}
