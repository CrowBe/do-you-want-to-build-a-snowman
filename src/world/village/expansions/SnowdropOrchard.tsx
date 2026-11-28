import { useMemo } from "react";
import type { VillageSegmentState } from "../../../game/types";
import { RepeatedProp, shapes, surfaces, BoxCollider } from "../../../engine";
import type { PropInstance } from "../../../engine";
import {
  Crate,
  Glow,
  LanternPost,
  LittlePine,
  RisingPiece,
  SnowBench,
  SnowPlatform,
} from "../segmentKit";

/**
 * The orchard: the one place in the world that is still growing something.
 *
 * Everywhere else the winter has stopped the work — the boat is frozen in, the
 * fair is shut for the night. Here the trees are flowering *because* it is
 * cold, which is why the garland only grows here and nowhere the child can
 * reach from the square.
 */

const BLOSSOM = ["#f7dbe4", "#fbeaf0", "#f3cdd8"] as const;

/**
 * A frost-apple tree: bare crooked limbs, blossom caught along them, and a few
 * apples that never fell.
 *
 * The blossom is one instanced sphere rather than eleven meshes — same shape,
 * eleven sizes — which is what keeps an orchard of these affordable.
 */
const CLUMPS = [
  [0, 1.95, 0, 0.62], [-0.52, 1.72, 0.18, 0.42], [0.48, 1.78, -0.2, 0.46],
  [-0.28, 2.24, -0.32, 0.36], [0.3, 2.3, 0.26, 0.34], [-0.62, 2.02, -0.18, 0.3],
  [0.66, 2.08, 0.14, 0.28],
] as const;

/**
 * Snow lying on top of each clump of blossom, so the crown keeps its lumps. One
 * cap over the whole crown was wider than the crown at the height it sat, and
 * read as a white disc floating over the tree.
 */
const CLUMP_SNOW: PropInstance[] = CLUMPS.map(([x, y, z, size]) => ({
  position: [x, y + size * 0.82 * 0.6, z],
  scale: [size * 0.8, size * 0.3, size * 0.8],
}));

function FrostAppleTree({ scale = 1, tint = 0 }: { scale?: number; tint?: number }) {
  const blossom = useMemo<PropInstance[]>(
    () => CLUMPS.map(([x, y, z, size], index) => ({
      position: [x, y, z],
      scale: [size, size * 0.82, size],
      color: BLOSSOM[(index + tint) % BLOSSOM.length],
    })),
    [tint],
  );
  const limbs = useMemo<PropInstance[]>(
    () => ([
      [-0.3, 1.5, 0.1, 0.5], [0.32, 1.55, -0.1, -0.55], [-0.12, 1.8, -0.3, 0.24],
      [0.14, 1.86, 0.28, -0.2],
    ] as const).map(([x, y, z, lean]) => ({
      position: [x, y, z],
      rotation: [0, 0, lean],
    })),
    [],
  );
  const apples = useMemo<PropInstance[]>(
    () => ([[-0.44, 1.52, 0.3], [0.5, 1.6, -0.06], [0.06, 2.06, 0.4]] as const).map(([x, y, z]) => ({
      position: [x, y, z],
    })),
    [],
  );

  return (
    <group scale={scale}>
      <mesh
        position={[0, 0.72, 0]}
        castShadow
        receiveShadow
        geometry={shapes.cylinder(0.16, 0.26, 1.44, 8)}
        material={surfaces.standard({ color: "#6f5340", roughness: 1 })}
      />
      {/* Limbs and fruit do not cast: they are small, and they sit under a
          crown that is already throwing a shadow of its own. */}
      <RepeatedProp
        geometry={shapes.cylinder(0.06, 0.09, 0.8, 6)}
        surface={{ color: "#6f5340", roughness: 1 }}
        instances={limbs}
      />
      <RepeatedProp
        geometry={shapes.sphere(1, 10, 7)}
        surface={{ roughness: 0.95, flatShading: true }}
        instances={blossom}
        castShadow
      />
      <RepeatedProp
        geometry={shapes.sphere(0.09, 8, 6)}
        surface={{ color: "#d1443f", roughness: 0.6 }}
        instances={apples}
      />
      <RepeatedProp
        geometry={shapes.sphere(1, 12, 8)}
        surface={{ color: "#eef4f9", roughness: 1 }}
        instances={CLUMP_SNOW}
      />
    </group>
  );
}

/** Picking ladder, leaning where somebody left it in the autumn. */
function PickingLadder() {
  const rungs = useMemo<PropInstance[]>(
    () => Array.from({ length: 6 }, (_, index) => ({
      position: [0, 0.42 + index * 0.32, 0],
      rotation: [0, 0, Math.PI / 2] as [number, number, number],
    })),
    [],
  );

  return (
    <group rotation={[0.34, 0, 0]}>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * 0.24, 1.1, 0]}
          castShadow
          geometry={shapes.box(0.07, 2.2, 0.06)}
          material={surfaces.standard({ color: "#a57c4f", roughness: 0.96 })}
        />
      ))}
      <RepeatedProp
        geometry={shapes.cylinder(0.028, 0.028, 0.5, 6)}
        surface={{ color: "#8b6647", roughness: 0.98 }}
        instances={rungs}
      />
    </group>
  );
}

/** Picking basket, half full, with a lid of snow over the fruit. */
function AppleBasket({ scale = 1 }: { scale?: number }) {
  return (
    <group scale={scale}>
      <mesh
        position={[0, 0.26, 0]}
        castShadow
        receiveShadow
        geometry={shapes.cylinder(0.34, 0.27, 0.52, 12)}
        material={surfaces.standard({ color: "#c4a06a", roughness: 1 })}
      />
      {[0.12, 0.3, 0.46].map((y) => (
        <mesh
          key={y}
          position={[0, y, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          geometry={shapes.torus(0.32, 0.022, 4, 14)}
          material={surfaces.standard({ color: "#9d7a4c", roughness: 1 })}
        />
      ))}
      <mesh
        position={[0, 0.55, 0]}
        scale={[1, 0.4, 1]}
        geometry={shapes.sphere(0.3, 12, 8)}
        material={surfaces.standard({ color: "#d1443f", roughness: 0.62 })}
      />
      <mesh
        position={[0, 0.63, 0]}
        scale={[0.9, 0.16, 0.9]}
        geometry={shapes.sphere(0.3, 12, 8)}
        material={surfaces.standard({ color: "#eef4f9", roughness: 1 })}
      />
    </group>
  );
}

/** The hive, wrapped up warm for the winter with a lamp beside it. */
function Beehive() {
  return (
    <group>
      {[0, 1, 2].map((tier) => (
        <mesh
          key={tier}
          position={[0, 0.22 + tier * 0.34, 0]}
          castShadow={tier === 2}
          receiveShadow
          geometry={shapes.box(0.78 - tier * 0.06, 0.32, 0.72 - tier * 0.06)}
          material={surfaces.standard({ color: tier % 2 ? "#e4d5b4" : "#d8c49c", roughness: 0.95 })}
        />
      ))}
      <mesh
        position={[0, 1.22, 0]}
        castShadow
        geometry={shapes.box(0.92, 0.1, 0.86)}
        material={surfaces.standard({ color: "#a5764c", roughness: 0.94 })}
      />
      <mesh
        position={[0, 1.32, 0]}
        scale={[0.46, 0.14, 0.44]}
        castShadow
        geometry={shapes.sphere(1, 12, 8)}
        material={surfaces.standard({ color: "#eef4f9", roughness: 1 })}
      />
      {/* Straw packed round the base, and the entrance slot left clear. */}
      <mesh
        position={[0, 0.08, 0.38]}
        geometry={shapes.box(0.3, 0.06, 0.04)}
        material={surfaces.standard({ color: "#4c3a2c", roughness: 1 })}
      />
      <mesh
        position={[0, 0.1, 0]}
        scale={[1.14, 0.22, 1.1]}
        castShadow
        geometry={shapes.sphere(0.5, 12, 8)}
        material={surfaces.standard({ color: "#c9b184", roughness: 1 })}
      />
      <Glow position={[0, 0.34, 0.5]} color="#f7d06c" scale={0.8} opacity={0.24} />
    </group>
  );
}

export function SnowdropOrchard({ segment }: { segment: VillageSegmentState }) {
  const at = segment.revealedAt;
  const trees: [number, number, number, number][] = [
    [8.3, 16.5, 1, 0], [13.0, 16.9, 0.88, 1], [8.7, 20.1, 0.94, 2], [12.9, 20.0, 1.04, 0],
  ];

  return (
    <group>
      <group>
        {trees.map(([x, z]) => (
          <BoxCollider key={`${x}-${z}`} args={[0.3, 1.2, 0.3]} position={[x, 1.2, z]} />
        ))}
        <BoxCollider args={[0.5, 0.7, 0.5]} position={[13.4, 0.7, 19.2]} />
        <BoxCollider args={[0.4, 0.4, 0.4]} position={[11.1, 0.4, 18.2]} />
      </group>

      <SnowPlatform
        centre={[10.6, 17.6]}
        size={[7.2, 7.2]}
        revealedAt={at}
        gaps={[[10, 14, 3]]}
        color="#eae7ee"
      />

      {/* Swept ground under the trees, where the picking is done. */}
      <RisingPiece position={[10.6, 0.03, 17.7]} delay={0.14} revealedAt={at}>
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
          geometry={shapes.circle(2.5, 28)}
          material={surfaces.standard({ color: "#ded9cd", roughness: 1 })}
        />
      </RisingPiece>

      {trees.map(([x, z, scale, tint], index) => (
        <RisingPiece key={`${x}-${z}`} position={[x, 0, z]} delay={0.28 + index * 0.12} revealedAt={at} spin={0.5} puff={2.4}>
          <FrostAppleTree scale={scale} tint={tint} />
        </RisingPiece>
      ))}

      <RisingPiece position={[9.1, 0, 17.3]} delay={0.76} revealedAt={at} spin={-0.4} puff={1.4}>
        <group rotation={[0, -0.9, 0]}><PickingLadder /></group>
      </RisingPiece>

      <RisingPiece position={[11.1, 0, 18.2]} delay={0.84} revealedAt={at} puff={1.2}>
        <AppleBasket />
      </RisingPiece>
      <RisingPiece position={[11.8, 0, 17.4]} delay={0.9} revealedAt={at}>
        <group rotation={[0, 0.6, 0]}><AppleBasket scale={0.78} /></group>
      </RisingPiece>

      <RisingPiece position={[13.4, 0, 19.2]} delay={0.96} revealedAt={at} spin={0.4} puff={1.8}>
        <group rotation={[0, -0.5, 0]}><Beehive /></group>
      </RisingPiece>

      <RisingPiece position={[10.2, 0, 15.4]} delay={1.02} revealedAt={at}>
        <group rotation={[0, 0.24, 0]}><SnowBench length={1.6} /></group>
      </RisingPiece>

      {([[8.0, 15.2, 0.5], [12.2, 15.0, 0.42]] as const).map(([x, z, size], index) => (
        <RisingPiece key={`${x}-${z}`} position={[x, 0, z]} delay={1.06 + index * 0.06} revealedAt={at}>
          <group rotation={[0, index * 0.8, 0]}><Crate size={size} color="#b39a76" /></group>
        </RisingPiece>
      ))}

      {([[7.6, 20.8, 0.78, 1], [13.8, 15.2, 0.7, 2]] as const).map(([x, z, scale, tint], index) => (
        <RisingPiece key={`${x}-${z}`} position={[x, 0, z]} delay={1.14 + index * 0.08} revealedAt={at} spin={0.6} puff={1.4}>
          <LittlePine scale={scale} tint={tint} />
        </RisingPiece>
      ))}

      {([[8.2, 14.6], [13.2, 14.7]] as const).map(([x, z], index) => (
        <RisingPiece key={`${x}-${z}`} position={[x, 0, z]} delay={1.24 + index * 0.08} revealedAt={at}>
          <LanternPost color={index % 2 ? "#f6b9a6" : "#f7d0b0"} height={1.8} />
        </RisingPiece>
      ))}
    </group>
  );
}
