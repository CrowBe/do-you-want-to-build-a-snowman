import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import type { Vec3, VillageSegmentState } from "../../../game/types";
import { RepeatedProp, shapes, surfaces, BoxCollider } from "../../../engine";
import type { PropInstance } from "../../../engine";
import {
  Brazier,
  Crate,
  Firewood,
  Glow,
  LanternPost,
  RisingPiece,
  SnowBench,
  SnowPlatform,
} from "../segmentKit";

/**
 * The workshop yard behind the market: where the fair's lanterns, ribbons and
 * bells are actually made.
 *
 * It is the market seen from the other side — the same colours, none of the
 * bunting, and everything half-finished. Reached only through the fair, which
 * is the point: you find the shop before you find the workroom.
 */

const RIBBON_COLORS = ["#e2687d", "#f7d06c", "#7fb8d8", "#8fc98a", "#c79ae0"] as const;

/**
 * Paper lanterns strung up to dry.
 *
 * Not `Bunting`: these hang as glowing paper on a line rather than as flags, and
 * they are the yard's whole light at night. One repeated shade for the row,
 * because the line sways as one piece.
 */
function DryingLine({ from, to, count = 7 }: { from: Vec3; to: Vec3; count?: number }) {
  const swing = useRef<Group>(null);
  const angle = Math.atan2(to[0] - from[0], to[2] - from[2]);
  const length = Math.hypot(to[0] - from[0], to[2] - from[2]);

  const { shades, caps } = useMemo(() => {
    const shades: PropInstance[] = [];
    const caps: PropInstance[] = [];
    for (let index = 0; index < count; index += 1) {
      const along = (index + 0.5) / count;
      const dip = Math.sin(along * Math.PI) * 0.36;
      const x = from[0] + (to[0] - from[0]) * along;
      const y = from[1] + (to[1] - from[1]) * along - dip - 0.3;
      const z = from[2] + (to[2] - from[2]) * along;
      const tall = 1 + (index % 3) * 0.1;
      shades.push({ position: [x, y, z], scale: [0.15, 0.17 * tall, 0.15] });
      // The paper glows the same warm white on every lantern; the colour is in
      // the lacquered rims, which is how a paper lantern is actually made.
      const color = RIBBON_COLORS[index % RIBBON_COLORS.length];
      caps.push({ position: [x, y + 0.16 * tall, z], color });
      caps.push({ position: [x, y - 0.16 * tall, z], color });
    }
    return { shades, caps };
  }, [count, from, to]);

  useFrame(({ clock }) => {
    // The whole line breathes together, the way a strung line does in a draught.
    if (swing.current) swing.current.rotation.z = Math.sin(clock.elapsedTime * 0.7) * 0.022;
  });

  return (
    <group ref={swing}>
      <mesh
        position={[(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 - 0.2, (from[2] + to[2]) / 2]}
        rotation={[0, angle + Math.PI / 2, Math.PI / 2]}
        geometry={shapes.cylinder(0.016, 0.016, length, 4)}
        material={surfaces.standard({ color: "#6b5a47", roughness: 1 })}
      />
      {/* Emissive rather than lit: the yard's glow comes from the stove, and a
          light per lantern is exactly what the light pool exists to prevent. */}
      <RepeatedProp
        geometry={shapes.sphere(1, 16, 12)}
        surface={{ color: "#ffe6bd", emissive: "#ffae52", emissiveIntensity: 1.6, roughness: 0.6 }}
        instances={shades}
      />
      <RepeatedProp geometry={shapes.cylinder(0.075, 0.075, 0.04, 12)} surface={{ roughness: 0.5 }} instances={caps} />
    </group>
  );
}

/** The long bench, with the work still on it. */
function Workbench() {
  const legs = useMemo<PropInstance[]>(
    () => ([[-1.1, -0.3], [1.1, -0.3], [-1.1, 0.3], [1.1, 0.3]] as const).map(([x, z]) => ({
      position: [x, 0.4, z],
    })),
    [],
  );
  const offcuts = useMemo<PropInstance[]>(
    () => ([[-0.7, 0.12], [-0.45, -0.1], [0.9, 0.06]] as const).map(([x, z], index) => ({
      position: [x, 0.9, z],
      rotation: [0, index * 0.7, 0] as [number, number, number],
      color: index % 2 ? "#e4d5b4" : "#d8c49c",
    })),
    [],
  );

  return (
    <group>
      <RepeatedProp
        geometry={shapes.box(0.12, 0.8, 0.12)}
        surface={{ color: "#6f5138", roughness: 0.97 }}
        instances={legs}
        castShadow
      />
      <mesh
        position={[0, 0.86, 0]}
        castShadow
        receiveShadow
        geometry={shapes.box(2.6, 0.12, 0.9)}
        material={surfaces.standard({ color: "#a5764c", roughness: 0.94 })}
      />
      <RepeatedProp
        geometry={shapes.box(0.3, 0.02, 0.22)}
        surface={{ roughness: 1 }}
        instances={offcuts}
      />
      {/* A half-made lantern clamped at one end, and the glue pot beside it. */}
      <mesh
        position={[-1.0, 1.06, -0.08]}
        castShadow
        geometry={shapes.cylinder(0.16, 0.16, 0.3, 8)}
        material={surfaces.standard({
          color: "#f7d06c",
          emissive: "#f7d06c",
          emissiveIntensity: 0.7,
          roughness: 0.55,
        })}
      />
      <mesh
        position={[0.62, 1.0, 0.1]}
        castShadow
        geometry={shapes.cylinder(0.12, 0.14, 0.18, 10)}
        material={surfaces.standard({ color: "#5b6670", metalness: 0.4, roughness: 0.6 })}
      />
    </group>
  );
}

/** Rack of ribbon reels, which is where the rosettes come from. */
function RibbonRack() {
  const reels = useMemo<PropInstance[]>(
    () => Array.from({ length: 8 }, (_, index) => ({
      position: [-0.6 + (index % 4) * 0.4, index < 4 ? 0.62 : 1.06, 0],
      rotation: [0, 0, Math.PI / 2] as [number, number, number],
      color: RIBBON_COLORS[index % RIBBON_COLORS.length],
    })),
    [],
  );

  return (
    <group>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * 0.82, 0.68, 0]}
          geometry={shapes.box(0.09, 1.36, 0.09)}
          material={surfaces.standard({ color: "#7d5738", roughness: 0.96 })}
        />
      ))}
      {[0.62, 1.06].map((y) => (
        <mesh
          key={y}
          position={[0, y, 0]}
          rotation={[0, 0, Math.PI / 2]}
          geometry={shapes.cylinder(0.028, 0.028, 1.7, 6)}
          material={surfaces.standard({ color: "#8b6647", roughness: 0.98 })}
        />
      ))}
      <RepeatedProp
        geometry={shapes.cylinder(0.14, 0.14, 0.16, 12)}
        surface={{ roughness: 0.8 }}
        instances={reels}
      />
      <mesh
        position={[0, 1.42, 0]}
        castShadow
        geometry={shapes.box(1.86, 0.08, 0.42)}
        material={surfaces.standard({ color: "#6f5138", roughness: 0.97 })}
      />
      <mesh
        position={[0, 1.5, 0]}
        scale={[0.92, 0.12, 0.24]}
        castShadow
        geometry={shapes.sphere(1, 12, 8)}
        material={surfaces.standard({ color: "#eef4f9", roughness: 1 })}
      />
    </group>
  );
}

/** Paper stock and cut shapes, stacked against the wall to keep dry. */
function PaperStack() {
  const sheets = useMemo<PropInstance[]>(
    () => Array.from({ length: 5 }, (_, index) => ({
      position: [index * 0.02, 0.06 + index * 0.05, 0],
      rotation: [0, index * 0.14, 0] as [number, number, number],
      color: index % 2 ? "#f3ead8" : "#e8dcc4",
    })),
    [],
  );

  return (
    <group>
      <RepeatedProp
        geometry={shapes.box(0.66, 0.05, 0.5)}
        surface={{ roughness: 1 }}
        instances={sheets}
        receiveShadow
      />
      <mesh
        position={[0.04, 0.34, 0]}
        rotation={[0, 0.3, 0]}
        castShadow
        geometry={shapes.cone(0.2, 0.28, 6)}
        material={surfaces.standard({ color: "#f7d06c", roughness: 0.7 })}
      />
    </group>
  );
}

export function CandlewickWorkshop({ segment }: { segment: VillageSegmentState }) {
  const at = segment.revealedAt;

  return (
    <group>
      <group>
        <BoxCollider args={[1.35, 0.5, 0.5]} position={[16.0, 0.5, -4.4]} />
        <BoxCollider args={[0.9, 0.75, 0.3]} position={[20.2, 0.75, -6.6]} />
        <BoxCollider args={[0.5, 0.6, 0.5]} position={[19.4, 0.6, -10.4]} />
      </group>

      <SnowPlatform
        centre={[17.6, -6.6]}
        size={[7.2, 11]}
        revealedAt={at}
        gaps={[[17.8, -1, 3]]}
        color="#e7e4ea"
      />

      {/* Swept yard down the middle, from the market gate to the far bench. */}
      <RisingPiece position={[17.7, 0.03, -6.6]} delay={0.14} revealedAt={at}>
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
          geometry={shapes.plane(3.2, 9)}
          material={surfaces.standard({ color: "#ded9cd", roughness: 1 })}
        />
      </RisingPiece>

      <RisingPiece position={[16.0, 0, -4.4]} delay={0.3} revealedAt={at} spin={0.4} puff={2.4}>
        <group rotation={[0, 0.16, 0]}><Workbench /></group>
      </RisingPiece>

      <RisingPiece position={[20.2, 0, -6.6]} delay={0.46} revealedAt={at} spin={-0.3} puff={2}>
        <group rotation={[0, -Math.PI / 2, 0]}><RibbonRack /></group>
      </RisingPiece>

      {/* The stove the glue pot lives on: the yard's only real light. */}
      <RisingPiece position={[19.4, 0, -3.4]} delay={0.58} revealedAt={at} puff={1.6}>
        <Brazier color="#ffb45a" scale={0.92} />
      </RisingPiece>

      <RisingPiece position={[15.4, 0, -8.6]} delay={0.66} revealedAt={at} puff={1.2}>
        <group rotation={[0, 0.5, 0]}><PaperStack /></group>
      </RisingPiece>

      <RisingPiece position={[19.4, 0, -10.4]} delay={0.72} revealedAt={at}>
        <group rotation={[0, -0.4, 0]}><Crate size={0.6} color="#9a7048" /></group>
      </RisingPiece>
      <RisingPiece position={[20.0, 0, -9.5]} delay={0.78} revealedAt={at}>
        <group rotation={[0, 0.7, 0]}><Crate size={0.46} color="#8a6242" /></group>
      </RisingPiece>

      <RisingPiece position={[15.2, 0, -11.2]} delay={0.84} revealedAt={at}>
        <group rotation={[0, Math.PI / 2, 0]}><Firewood snow /></group>
      </RisingPiece>

      <RisingPiece position={[17.6, 0, -11.4]} delay={0.9} revealedAt={at}>
        <group rotation={[0, -0.2, 0]}><SnowBench length={1.5} /></group>
      </RisingPiece>

      {([[15.6, -2.2], [19.9, -12.0]] as const).map(([x, z], index) => (
        <RisingPiece key={`${x}-${z}`} position={[x, 0, z]} delay={0.98 + index * 0.08} revealedAt={at}>
          <LanternPost color={index % 2 ? "#f6c854" : "#ef9a7c"} height={2} />
        </RisingPiece>
      ))}

      <RisingPiece position={[17.6, 0, -6.6]} delay={1.1} revealedAt={at}>
        <group>
          <DryingLine from={[-1.9, 2.4, -1.4]} to={[1.9, 2.4, -1.1]} />
          <DryingLine from={[-1.9, 2.4, 2.2]} to={[1.9, 2.4, 2.5]} count={6} />
        </group>
      </RisingPiece>

      <Glow position={[17.6, 1.4, -6.6]} color="#ffcf82" scale={5} opacity={0.16} />
    </group>
  );
}
