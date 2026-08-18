import { useMemo } from "react";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { DoubleSide } from "three";
import type { VillageSegmentState } from "../../../game/types";
import { RepeatedProp, type PropInstance } from "../../../rendering/RepeatedProp";
import { shapes, surfaces } from "../../../rendering/sharedSurfaces";
import {
  Bunting,
  Crate,
  LanternPost,
  LittlePine,
  RisingPiece,
  Sled,
  SnowBench,
  SnowPlatform,
} from "../segmentKit";

/**
 * The sledding run, out along the ridge past the overlook.
 *
 * The furthest place in the world from the snow circle, and the only one you
 * reach through two others — which is why it is the one that is purely for
 * fun. Everywhere else has work in it: a bake oven, a fishing hut, a workbench.
 * This has a hill and some sleds.
 */

const FLAG_COLORS = ["#e2687d", "#f7d06c", "#7fb8d8", "#8fc98a"] as const;

/**
 * The run itself: a packed lane with a bank thrown up either side, falling away
 * from the start platform at the ridge end.
 *
 * The banks are one instanced mound apiece rather than a row of meshes — the
 * same trick `SnowPlatform` uses for its rim, and for the same reason.
 */
function TobogganRun({ length = 6.4 }: { length?: number }) {
  const banks = useMemo<PropInstance[]>(() => {
    const mounds: PropInstance[] = [];
    const steps = Math.round(length / 0.72);
    for (let index = 0; index < steps; index += 1) {
      const along = -length / 2 + (index + 0.5) * (length / steps);
      // The run drops as it goes, so the banks drop with it.
      const fall = (index / steps) * 0.34;
      for (const side of [-1, 1]) {
        mounds.push({
          position: [along, 0.16 - fall, side * 1.15],
          scale: [0.5 + (index % 3) * 0.08, 0.34, 0.42],
          rotation: (index % 4) * 0.4,
          color: index % 2 ? "#eef4f9" : "#e6eef6",
        });
      }
    }
    return mounds;
  }, [length]);

  return (
    <group>
      {/* Packed lane, tipped along its length so it reads as a slope. */}
      <mesh
        position={[0, 0.06, 0]}
        rotation={[0, 0, -0.05]}
        receiveShadow
        geometry={shapes.box(length, 0.12, 1.9)}
        material={surfaces.standard({ color: "#dfe9f2", roughness: 0.86 })}
      />
      {/* Two sled-widths of scoured ice down the middle of the packed snow:
          without it the lane is snow on snow and the run reads as a gap between
          two banks rather than as something anybody has slid down. */}
      {[-0.3, 0.3].map((z) => (
        <mesh
          key={z}
          position={[0, 0.135, z]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
          geometry={shapes.plane(length - 0.5, 0.44)}
          material={surfaces.standard({ color: "#bcd6e8", metalness: 0.05, roughness: 0.42 })}
        />
      ))}
      {/* Banked snow on flat snow: a shadow pass on these buys nothing that
          their own shading does not already say. */}
      <RepeatedProp
        geometry={shapes.sphere(1, 10, 7)}
        surface={{ roughness: 0.98 }}
        instances={banks}
        receiveShadow
      />
    </group>
  );
}

/** The start platform at the top, with a step up and a rail to hold. */
function StartRamp() {
  const posts = useMemo<PropInstance[]>(
    () => ([[-0.7, -0.8], [0.7, -0.8], [-0.7, 0.8], [0.7, 0.8]] as const).map(([x, z]) => ({
      position: [x, 0.23, z],
    })),
    [],
  );

  return (
    <group>
      <RepeatedProp
        geometry={shapes.cylinder(0.1, 0.12, 0.46, 7)}
        surface={{ color: "#6f5138", roughness: 0.98 }}
        instances={posts}
        castShadow
      />
      <mesh
        position={[0, 0.52, 0]}
        castShadow
        receiveShadow
        geometry={shapes.box(1.8, 0.12, 2)}
        material={surfaces.standard({ color: "#8a6547", roughness: 0.95 })}
      />
      {/* Trodden snow packed over the deck, not a tablecloth: it stops short of
          the edges so the timber underneath still reads. */}
      <mesh
        position={[0, 0.58, 0]}
        scale={[0.74, 0.05, 0.82]}
        receiveShadow
        geometry={shapes.sphere(1, 12, 8)}
        material={surfaces.standard({ color: "#e4ecf4", roughness: 1 })}
      />
      {/* A short ramp down onto the lane, so the platform is not a cliff. */}
      <mesh
        position={[-1.28, 0.28, 0]}
        rotation={[0, 0, 0.36]}
        castShadow
        receiveShadow
        geometry={shapes.box(1.3, 0.12, 1.9)}
        material={surfaces.standard({ color: "#9a7048", roughness: 0.96 })}
      />
      <mesh
        position={[0.86, 0.98, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
        geometry={shapes.cylinder(0.05, 0.05, 1.9, 7)}
        material={surfaces.standard({ color: "#8f6a4b", roughness: 0.97 })}
      />
      {[-0.85, 0.85].map((z) => (
        <mesh
          key={z}
          position={[0.86, 0.74, z]}
          castShadow
          geometry={shapes.box(0.1, 0.5, 0.1)}
          material={surfaces.standard({ color: "#6f5138", roughness: 0.97 })}
        />
      ))}
    </group>
  );
}

/** Marker flags down the side of the run. */
function RunFlags({ count = 5, spacing = 1.3 }: { count?: number; spacing?: number }) {
  const poles = useMemo<PropInstance[]>(
    () => Array.from({ length: count }, (_, index) => ({
      position: [-((count - 1) / 2) * spacing + index * spacing, 0.44, 0],
    })),
    [count, spacing],
  );
  const flags = useMemo<PropInstance[]>(
    () => Array.from({ length: count }, (_, index) => ({
      position: [-((count - 1) / 2) * spacing + index * spacing + 0.13, 0.76, 0],
      rotation: [0, 0, -Math.PI / 2] as [number, number, number],
      color: FLAG_COLORS[index % FLAG_COLORS.length],
    })),
    [count, spacing],
  );

  return (
    <group>
      <RepeatedProp
        geometry={shapes.cylinder(0.025, 0.03, 0.88, 5)}
        surface={{ color: "#7d5738", roughness: 0.96 }}
        instances={poles}
      />
      <RepeatedProp
        geometry={shapes.cone(0.13, 0.26, 3)}
        surface={{ roughness: 0.88, side: DoubleSide }}
        instances={flags}
      />
    </group>
  );
}

/** The rack the sleds wait on at the top of the hill. */
function SledRack() {
  return (
    <group>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * 0.62, 0.34, 0]}
          rotation={[0, 0, side * 0.16]}
          castShadow
          geometry={shapes.box(0.1, 0.68, 0.1)}
          material={surfaces.standard({ color: "#6f5138", roughness: 0.97 })}
        />
      ))}
      <mesh
        position={[0, 0.62, 0]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow
        geometry={shapes.cylinder(0.05, 0.05, 1.5, 7)}
        material={surfaces.standard({ color: "#8f6a4b", roughness: 0.97 })}
      />
      <group position={[-0.3, 0.1, 0.12]} rotation={[0, 0.4, 0]} scale={0.86}><Sled /></group>
      <group position={[0.42, 0.1, -0.14]} rotation={[0, -0.6, 0]} scale={0.8}><Sled /></group>
    </group>
  );
}

export function SugarloafSlopes({ segment }: { segment: VillageSegmentState }) {
  const at = segment.revealedAt;

  return (
    <group>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[4.2, 0.5, 3.3]} position={[10, -0.48, 25.9]} friction={0.8} />
        {/* The start platform is a step up, not a wall. */}
        <CuboidCollider args={[0.9, 0.3, 1]} position={[13.1, 0.3, 27.4]} friction={0.9} />
        <CuboidCollider args={[0.75, 0.5, 0.2]} position={[7.4, 0.5, 23.4]} />
      </RigidBody>

      <SnowPlatform
        centre={[10, 25.9]}
        size={[8.4, 6.6]}
        revealedAt={at}
        gaps={[[5.5, 25.4, 2.6]]}
        color="#e3ecf6"
      />

      <RisingPiece position={[9.9, 0, 27.4]} delay={0.18} revealedAt={at} puff={3.2}>
        <TobogganRun />
      </RisingPiece>

      <RisingPiece position={[13.1, 0, 27.4]} delay={0.34} revealedAt={at} spin={0.3} puff={2.2}>
        <StartRamp />
      </RisingPiece>

      {/* A line of markers either side of the run, set just outside the banks. */}
      <RisingPiece position={[9.9, 0, 28.9]} delay={0.48} revealedAt={at}>
        <RunFlags />
      </RisingPiece>
      <RisingPiece position={[9.9, 0, 25.9]} delay={0.54} revealedAt={at}>
        <RunFlags count={4} spacing={1.5} />
      </RisingPiece>

      <RisingPiece position={[12.6, 0, 25.4]} delay={0.62} revealedAt={at} spin={-0.4} puff={1.8}>
        <group rotation={[0, -0.5, 0]}><SledRack /></group>
      </RisingPiece>

      {/* One that got away, left where it stopped at the bottom of the run. */}
      <RisingPiece position={[6.9, 0, 26.9]} delay={0.72} revealedAt={at} spin={0.8} puff={1.2}>
        <group rotation={[0, 1.2, 0]}><Sled /></group>
      </RisingPiece>

      <RisingPiece position={[7.4, 0, 23.4]} delay={0.8} revealedAt={at}>
        <group rotation={[0, 0.4, 0]}><SnowBench length={1.5} /></group>
      </RisingPiece>

      {([[11.4, 23.3, 0.56], [12.1, 23.7, 0.44]] as const).map(([x, z, size], index) => (
        <RisingPiece key={`${x}-${z}`} position={[x, 0, z]} delay={0.86 + index * 0.07} revealedAt={at}>
          <group rotation={[0, index * 0.9, 0]}><Crate size={size} color="#9a7048" /></group>
        </RisingPiece>
      ))}

      {([[6.4, 29.0, 0.82, 0], [13.9, 29.0, 0.74, 2], [6.2, 23.0, 0.68, 1]] as const).map(([x, z, scale, tint], index) => (
        <RisingPiece key={`${x}-${z}`} position={[x, 0, z]} delay={0.94 + index * 0.08} revealedAt={at} spin={0.6} puff={1.4}>
          <LittlePine scale={scale} tint={tint} />
        </RisingPiece>
      ))}

      {([[6.2, 25.4], [13.8, 24.4]] as const).map(([x, z], index) => (
        <RisingPiece key={`${x}-${z}`} position={[x, 0, z]} delay={1.12 + index * 0.08} revealedAt={at}>
          <LanternPost color={index % 2 ? "#bfe8ff" : "#a8d8ff"} height={1.9} />
        </RisingPiece>
      ))}

      {/* The finish line, strung across the bottom of the run. */}
      <RisingPiece position={[10, 0, 25.9]} delay={1.24} revealedAt={at}>
        <Bunting from={[-3.2, 2.5, 1.3]} to={[-3.2, 2.5, -1.5]} colors={FLAG_COLORS} count={8} sag={0.5} />
      </RisingPiece>
    </group>
  );
}
