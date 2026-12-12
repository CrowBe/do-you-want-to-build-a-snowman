import { goSkate, spin } from "../../../player/adventure";
import { useGameStore } from "../../../game/state/gameStore";
import { useMemo } from "react";
import type { VillageSegmentState } from "../../../game/types";
import { RepeatedProp, shapes, surfaces, BoxCollider } from "../../../engine";
import type { PropInstance } from "../../../engine";
import { PooledLight } from "../../../engine";
import {
  Brazier,
  Firewood,
  Glow,
  IceSheet,
  LanternPost,
  LittlePine,
  RisingPiece,
  SnowBench,
  SnowPlatform,
} from "../segmentKit";

/** Reeds and dry grass poking through the shore ice. */
function Reeds({ count = 7, color = "#b6a173" }: { count?: number; color?: string }) {
  const stalks = useMemo<PropInstance[]>(
    () => Array.from({ length: count }, (_, index) => {
      const angle = index * 1.31;
      return {
        position: [Math.cos(angle) * 0.18, 0.22, Math.sin(angle) * 0.14],
        rotation: [Math.sin(angle) * 0.22, angle, Math.cos(angle) * 0.26],
        scale: [1, (0.44 + (index % 3) * 0.12) / 0.44, 1],
        color: index % 3 ? color : "#8f9a6d",
      };
    }),
    [color, count],
  );

  return (
    <RepeatedProp
      geometry={shapes.cone(0.022, 0.44, 4)}
      surface={{ roughness: 1 }}
      instances={stalks}
      castShadow
    />
  );
}

/** The glade lodge: shuttered, lamplit, and clearly somebody's. */
function Lodge() {
  return (
    <group>
      <mesh
        position={[0, 1.05, 0]}
        castShadow
        receiveShadow
        geometry={shapes.box(3.1, 2.1, 2.5)}
        material={surfaces.standard({ color: "#e7c88e", roughness: 0.92 })}
      />
      {/* Log courses across the front, so it reads as timber not a painted box. */}
      {[0.42, 0.94, 1.46, 1.98].map((y) => (
        <mesh
          key={y}
          position={[0, y, -1.27]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
          geometry={shapes.cylinder(0.09, 0.09, 3.06, 6)}
          material={surfaces.standard({ color: "#d8b87e", roughness: 0.96 })}
        />
      ))}
      <mesh
        position={[0, 2.5, 0]}
        rotation={[0, Math.PI / 4, 0]}
        castShadow
        geometry={shapes.cone(2.25, 1.45, 4)}
        material={surfaces.standard({ color: "#39715c", roughness: 0.88, flatShading: true })}
      />
      {/* Snow over the top three-quarters of the roof: the roof's own cone,
          scaled about the same apex, so it lies on the slope with a lip of
          overhang instead of flaring out above it. */}
      <mesh
        position={[0, 2.72, 0]}
        rotation={[0, Math.PI / 4, 0]}
        scale={0.75}
        castShadow
        geometry={shapes.cone(2.25, 1.45, 4)}
        material={surfaces.standard({ color: "#eef4f9", roughness: 1, flatShading: true })}
      />
      {/* Door, step, and a window with a lamp behind it. */}
      <mesh
        position={[0, 0.72, -1.29]}
        castShadow
        geometry={shapes.box(0.68, 1.4, 0.08)}
        material={surfaces.standard({ color: "#a45a50", roughness: 0.8 })}
      />
      <mesh
        position={[0, 0.09, -1.62]}
        castShadow
        receiveShadow
        geometry={shapes.box(1.1, 0.18, 0.5)}
        material={surfaces.standard({ color: "#8b765f", roughness: 0.94 })}
      />
      <group position={[1.02, 1.34, -1.28]}>
        <mesh
          castShadow
          geometry={shapes.box(0.66, 0.66, 0.1)}
          material={surfaces.standard({ color: "#76543e", roughness: 0.86 })}
        />
        <mesh
          position={[0, 0, -0.06]}
          geometry={shapes.box(0.5, 0.5, 0.05)}
          material={surfaces.standard({
            color: "#ffd98f",
            emissive: "#f6a63a",
            emissiveIntensity: 2.1,
            roughness: 0.32,
          })}
        />
        <Glow position={[0, 0, -0.16]} color="#ffc46a" scale={1.1} opacity={0.4} />
        <PooledLight position={[0, 0, -0.4]} color="#ffbd62" intensity={1.6} distance={4.4} />
      </group>
      {/* Firewood stacked under the eave. */}
      <group position={[-1.72, 0, -0.4]} rotation={[0, Math.PI / 2, 0]}>
        <Firewood rows={[{ y: 0.12, count: 3 }, { y: 0.34, count: 2 }]} length={0.86} segments={8} />
      </group>
    </group>
  );
}

export function WoodlandGlade({ segment }: { segment: VillageSegmentState }) {
  const at = segment.revealedAt;
  const pines: [number, number, number, number][] = [
    [-5.1, 15.3, 0.94, 0], [5.1, 15.5, 0.84, 1], [-5.2, 20.3, 1.02, 2],
    [5.0, 20.2, 0.9, 3], [-2.6, 20.6, 0.72, 1], [2.4, 14.9, 0.68, 2],
  ];

  return (
    <group>
      <group>
        <BoxCollider args={[1.55, 1.2, 1.25]} position={[-3.7, 1.2, 18.6]} />
        {pines.map(([x, z]) => (
          <BoxCollider key={`${x}-${z}`} args={[0.28, 1.15, 0.28]} position={[x, 1.15, z]} />
        ))}
      </group>

      <SnowPlatform
        centre={[0, 17.6]}
        size={[12, 7.2]}
        revealedAt={at}
        gaps={[[0, 14, 3.4], [0, 21.2, 3]]}
      />

      {/* Swept ground around the meeting spot, where the pines were cleared. */}
      <RisingPiece position={[0, 0.03, 17.9]} delay={0.14} revealedAt={at}>
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
          geometry={shapes.circle(2.6, 28)}
          material={surfaces.standard({ color: "#ded9cd", roughness: 1 })}
        />
      </RisingPiece>

      <RisingPiece position={[3.0, 0.04, 17.8]} delay={0.3} revealedAt={at} puff={2.2}>
        <group>
          <group onClick={e => { e.stopPropagation(); if (useGameStore.getState().mode === "skating") spin(); else goSkate(); }}>
            <IceSheet radius={1.5} squash={1.3} />
          </group>
          <group position={[-1.5, 0.1, 1.1]}><Reeds /></group>
          <group position={[1.7, 0.1, -1.0]}><Reeds count={5} /></group>
        </group>
      </RisingPiece>

      <RisingPiece position={[-3.7, 0, 18.6]} delay={0.42} revealedAt={at} spin={0.3} puff={2.6}>
        <Lodge />
      </RisingPiece>

      <RisingPiece position={[1.5, 0, 15.6]} delay={0.56} revealedAt={at} puff={1.2}>
        <Brazier color="#ff9a45" />
      </RisingPiece>

      <RisingPiece position={[-1.9, 0, 16.1]} delay={0.62} revealedAt={at}>
        <group rotation={[0, 0.5, 0]}><SnowBench /></group>
      </RisingPiece>
      <RisingPiece position={[4.6, 0, 19.5]} delay={0.68} revealedAt={at}>
        <group rotation={[0, -0.8, 0]}><SnowBench length={1.4} /></group>
      </RisingPiece>

      {pines.map(([x, z, scale, tint], index) => (
        <RisingPiece key={`${x}-${z}`} position={[x, 0, z]} delay={0.7 + index * 0.09} revealedAt={at} spin={0.6} puff={1.4}>
          <LittlePine scale={scale} tint={tint} />
        </RisingPiece>
      ))}

      {[-1.7, 1.7].map((x, index) => (
        <RisingPiece key={x} position={[x, 0, 14.5]} delay={0.9 + index * 0.1} revealedAt={at}>
          <LanternPost color="#f7d06c" />
        </RisingPiece>
      ))}
    </group>
  );
}
