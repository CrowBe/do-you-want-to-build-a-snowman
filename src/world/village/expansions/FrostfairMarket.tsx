import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { DoubleSide } from "three";
import type { VillageSegmentState } from "../../../game/types";
import { shapes, surfaces } from "../../../rendering/sharedSurfaces";
import {
  Brazier,
  Bunting,
  Crate,
  Glow,
  LanternPost,
  RisingPiece,
  SnowPlatform,
} from "../segmentKit";

const BUNTING_COLORS = ["#d94b5f", "#f5c250", "#4e91c8", "#e9f0f6", "#835a91"] as const;

/**
 * A market stall: striped awning, a counter with wares on it, a lantern hooked
 * to the frame, and a scatter of snow along the canopy ridge.
 */
function MarketStall({ color, accent, wares }: { color: string; accent: string; wares: string }) {
  return (
    <group>
      <mesh
        position={[0, 0.95, 0]}
        castShadow
        receiveShadow
        geometry={shapes.box(2.3, 0.14, 1.35)}
        material={surfaces.standard({ color: "#916744", roughness: 0.9 })}
      />
      <mesh
        position={[0, 0.5, 0.6]}
        castShadow
        geometry={shapes.box(2.24, 0.86, 0.1)}
        material={surfaces.standard({ color: "#7d5738", roughness: 0.96 })}
      />
      {[-0.95, 0.95].map((x) => (
        <mesh
          key={x}
          position={[x, 1.75, 0]}
          castShadow
          geometry={shapes.box(0.08, 2.7, 0.08)}
          material={surfaces.standard({ color: "#765037", roughness: 1 })}
        />
      ))}
      {/* Ridged awning: two sloped panels of striped canvas meeting at a pole,
          with snow lying along the ridge and a hem hanging off the front eave. */}
      {([-1, 1] as const).map((side) => (
        <group key={side} position={[0, 2.8, side * 0.45]} rotation={[side * 0.42, 0, 0]}>
          {Array.from({ length: 7 }, (_, index) => (
            <mesh
              key={index}
              position={[-1.07 + index * 0.357, 0, 0]}
              castShadow
              receiveShadow
              geometry={shapes.box(0.357, 0.06, 0.99)}
              material={surfaces.standard({ color: index % 2 ? color : "#fff4e2", roughness: 0.86 })}
            />
          ))}
          {/* Snow only gathers near the ridge; covering the panel hides the
              stripes, which are the whole point of an awning. */}
          <mesh
            position={[0, 0.055, -side * 0.3]}
            castShadow
            geometry={shapes.box(2.44, 0.05, 0.36)}
            material={surfaces.standard({ color: "#eef4f9", roughness: 1 })}
          />
        </group>
      ))}
      <mesh
        position={[0, 3.05, 0]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow
        geometry={shapes.capsule(0.06, 2.5, 4, 8)}
        material={surfaces.standard({ color: "#7d5738", roughness: 0.95 })}
      />
      <mesh
        position={[0, 3.12, 0]}
        rotation={[0, 0, Math.PI / 2]}
        scale={[1, 1, 0.5]}
        castShadow
        geometry={shapes.capsule(0.07, 2.4, 4, 8)}
        material={surfaces.standard({ color: "#f2f7fb", roughness: 1 })}
      />
      {/* Scalloped hem along the front edge of the awning. */}
      {[-0.9, -0.45, 0, 0.45, 0.9].map((x) => (
        <mesh
          key={x}
          position={[x, 2.5, -0.92]}
          rotation={[0, 0, Math.PI]}
          castShadow
          geometry={shapes.cone(0.24, 0.3, 3)}
          material={surfaces.standard({ color: accent, roughness: 0.88, side: DoubleSide })}
        />
      ))}
      {/* What is actually for sale, so no two stalls read the same. */}
      {wares === "fruit"
        ? [-0.55, 0, 0.55].map((x, index) => (
          <mesh
            key={x}
            position={[x, 1.14, -0.16]}
            castShadow
            geometry={shapes.sphere(0.17 + index * 0.02, 10, 7)}
            material={surfaces.standard({ color: index % 2 ? accent : "#e2603f", roughness: 0.72 })}
          />
        ))
        : wares === "bells"
          ? [-0.6, -0.18, 0.24, 0.66].map((x, index) => (
            <mesh
              key={x}
              position={[x, 1.16, -0.14]}
              scale={[1, 0.9, 0.85]}
              castShadow
              geometry={shapes.sphere(0.12, 12, 8)}
              material={surfaces.standard({
                color: index % 2 ? "#f0bf4d" : "#e8d7a8",
                metalness: 0.5,
                roughness: 0.32,
              })}
            />
          ))
          : [-0.62, -0.2, 0.22, 0.64].map((x, index) => (
            <mesh
              key={x}
              position={[x, 1.16, -0.14]}
              rotation={[0, index * 0.5, 0]}
              castShadow
              geometry={shapes.box(0.3, 0.26, 0.34)}
              material={surfaces.standard({ color: index % 2 ? color : accent, roughness: 0.9 })}
            />
          ))}
      <group position={[0.95, 2.36, 0.1]}>
        <mesh
          castShadow
          geometry={shapes.box(0.2, 0.26, 0.2)}
          material={surfaces.standard({
            color: "#ffd48a",
            emissive: "#ffab3c",
            emissiveIntensity: 2.2,
            roughness: 0.35,
          })}
        />
        <Glow position={[0, 0, 0]} color="#ffc46a" scale={1} opacity={0.45} />
      </group>
    </group>
  );
}

/** Carved ice, catching the light. Every fair needs one show-off piece. */
function IceSculpture() {
  return (
    <group>
      <mesh
        position={[0, 0.14, 0]}
        scale={[1, 0.3, 1]}
        castShadow
        receiveShadow
        geometry={shapes.cylinder(0.62, 0.7, 0.9, 10)}
        material={surfaces.standard({ color: "#d6e7f0", roughness: 0.4, metalness: 0.05 })}
      />
      <mesh
        position={[0, 0.78, 0]}
        scale={[0.62, 1, 0.5]}
        castShadow
        geometry={shapes.octahedron(0.72, 0)}
        material={surfaces.standard({
          color: "#a6dcec",
          transparent: true,
          opacity: 0.72,
          roughness: 0.16,
          metalness: 0.08,
        })}
      />
      <mesh
        position={[0, 1.42, -0.12]}
        rotation={[0.4, 0, 0]}
        scale={[0.34, 0.86, 0.34]}
        castShadow
        geometry={shapes.octahedron(0.5, 0)}
        material={surfaces.standard({
          color: "#c2e6f3",
          transparent: true,
          opacity: 0.76,
          roughness: 0.14,
          metalness: 0.08,
        })}
      />
      <Glow position={[0, 0.9, 0]} color="#9fdcf0" scale={2} opacity={0.28} />
    </group>
  );
}

export function FrostfairMarket({ segment }: { segment: VillageSegmentState }) {
  const at = segment.revealedAt;
  const stalls: [number, number, number, string, string, string][] = [
    [15.9, 7.6, 0.5, "#d94b5f", "#fff0c9", "fruit"],
    [19.4, 6.4, -0.6, "#4e91c8", "#f5c250", "bells"],
    [15.9, 1.2, 0.7, "#835a91", "#ef9a7c", "parcels"],
    [19.5, 2.2, -0.5, "#3f8c6e", "#f7d06c", "fruit"],
  ];

  return (
    <group>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[3.6, 0.5, 6]} position={[17.6, -0.48, 5]} friction={0.8} />
        {stalls.map(([x, z]) => (
          <CuboidCollider key={`${x}-${z}`} args={[1.2, 1.4, 0.8]} position={[x, 1.4, z]} />
        ))}
        <CuboidCollider args={[0.7, 1, 0.7]} position={[17.4, 1, 10.1]} />
      </RigidBody>

      <SnowPlatform
        centre={[17.6, 5]}
        size={[7.2, 12]}
        revealedAt={at}
        gaps={[[14, 3.4, 4.6]]}
      />

      <RisingPiece position={[17.7, 0.03, 5]} delay={0.14} revealedAt={at}>
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
          geometry={shapes.plane(3.4, 9.6)}
          material={surfaces.standard({ color: "#ded9cd", roughness: 1 })}
        />
      </RisingPiece>

      {stalls.map(([x, z, rotation, color, accent, wares], index) => (
        <RisingPiece key={`${x}-${z}`} position={[x, 0, z]} delay={0.3 + index * 0.13} revealedAt={at} spin={0.4} puff={2.2}>
          <group rotation={[0, rotation, 0]}>
            <MarketStall color={color} accent={accent} wares={wares} />
          </group>
        </RisingPiece>
      ))}

      <RisingPiece position={[18.5, 0, 4.4]} delay={0.82} revealedAt={at} puff={1.2}>
        <Brazier color="#ff9a45" scale={1.1} />
      </RisingPiece>

      <RisingPiece position={[17.4, 0, 10.1]} delay={0.88} revealedAt={at} spin={0.8} puff={1.6}>
        <IceSculpture />
      </RisingPiece>

      {([[16.2, 3.4, 0.62], [19.3, 9.4, 0.5], [16.4, 9.9, 0.44]] as const).map(([x, z, size], index) => (
        <RisingPiece key={`${x}-${z}`} position={[x, 0, z]} delay={0.9 + index * 0.07} revealedAt={at}>
          <group rotation={[0, index * 0.7, 0]}>
            <Crate size={size} />
            {index === 0 ? <group position={[0.1, size, -0.05]} rotation={[0, 0.4, 0]}><Crate size={size * 0.72} color="#8a6242" /></group> : null}
          </group>
        </RisingPiece>
      ))}

      {/* The third lamp used to stand at [17.8, 0.1], in the middle of what is
          now the lane down to the workshop, so it has moved aside — the same
          thing that happened to three of the village's own lanterns. */}
      {([[15.5, 4.6], [19.7, 4.4], [19.6, 0.3]] as const).map(([x, z], index) => (
        <RisingPiece key={`${x}-${z}`} position={[x, 0, z]} delay={1 + index * 0.08} revealedAt={at}>
          <LanternPost color={index % 2 ? "#ef7d72" : "#f6c854"} height={2.1} />
        </RisingPiece>
      ))}

      {/* Bunting strung the length of the lane, which is what makes it a fair.
          Authored relative to the market's centre so it rises with everything
          else instead of swinging in from the far side of the world. */}
      <RisingPiece position={[17.6, 0, 5]} delay={1.15} revealedAt={at}>
        <group>
          <Bunting from={[-2.1, 2.4, -0.4]} to={[2.1, 2.4, -0.6]} colors={BUNTING_COLORS} />
          <Bunting from={[-1.7, 2.5, -3.8]} to={[1.9, 2.5, -2.8]} colors={BUNTING_COLORS} count={9} />
          <Bunting from={[-1.7, 2.5, 2.6]} to={[1.8, 2.5, 1.4]} colors={BUNTING_COLORS} count={9} />
          <Bunting from={[0.2, 2.2, -4.9]} to={[-1.7, 2.5, -3.8]} colors={BUNTING_COLORS} count={6} sag={0.34} />
        </group>
      </RisingPiece>
    </group>
  );
}
