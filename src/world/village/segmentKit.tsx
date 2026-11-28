import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, DoubleSide, type Group, type Mesh } from "three";
import type { Vec3 } from "../../game/types";
import { RepeatedProp, shapes, surfaces } from "../../engine";
import type { PropInstance } from "../../engine";
import { PooledLight } from "../../engine";
import { getGlowTexture } from "../../rendering/proceduralTextures";
import { risingRuntime } from "./risingRuntime";

/**
 * The kit every revealed place is built from.
 *
 * Each segment used to hand-roll its own risen slab, its own lantern and its
 * own pines. Sharing them means a new place is a list of props rather than a
 * new pile of geometry, and an improvement to the snow banks or the rising
 * animation lands everywhere at once.
 */

function noise(seed: number) {
  return Math.abs((Math.sin(seed * 91.7) * 43758.5453) % 1);
}

/**
 * The clock every rising piece runs on.
 *
 * Mounted once, next to the expansions. `risingRuntime` holds the pieces; this
 * reads the wall clock once a frame instead of once per piece, and does nothing
 * at all once they have all landed and dropped out of the registry.
 */
export function RisingPieces() {
  useFrame(() => {
    if (risingRuntime.count === 0) return;
    risingRuntime.advance(Date.now());
  });
  return null;
}

/**
 * A piece of scenery pushing itself up out of the snow.
 *
 * It overshoots slightly and settles, unwinds a little spin on the way up, and
 * throws a ring of disturbed snow outwards as it lands. The animation itself
 * lives in `risingRuntime`, so 170 of these across an open world cost one frame
 * callback between them rather than one each.
 */
export function RisingPiece({
  children,
  delay = 0,
  position,
  revealedAt,
  spin = 0,
  puff = 0,
}: {
  children: ReactNode;
  delay?: number;
  position: [number, number, number];
  revealedAt: number;
  spin?: number;
  puff?: number;
}) {
  const group = useRef<Group>(null);
  const ring = useRef<Mesh>(null);
  const restY = position[1];

  useLayoutEffect(() => {
    if (!group.current) return;
    return risingRuntime.register({
      group: group.current,
      ring: ring.current,
      restY,
      delay,
      revealedAt,
      spin,
      puff,
    });
  }, [delay, puff, restY, revealedAt, spin]);

  return (
    <>
      <group ref={group} position={position} scale={0.05}>{children}</group>
      {puff > 0 ? (
        <mesh
          ref={ring}
          position={[position[0], position[1] + 0.06, position[2]]}
          rotation={[-Math.PI / 2, 0, 0]}
          visible={false}
          geometry={shapes.ring(0.5, 1, 26)}
        >
          {/* Each ring fades on its own clock, so this material has to stay
              private — written as JSX rather than taken from `surfaces`. */}
          <meshBasicMaterial color="#ffffff" transparent opacity={0} depthWrite={false} fog={false} />
        </mesh>
      ) : null}
    </>
  );
}

/** Soft additive halo, so a lit thing actually reads as a light source. */
export function Glow({ position, color = "#ffcf82", scale = 1, opacity = 0.6 }: {
  position: Vec3;
  color?: string;
  scale?: number;
  opacity?: number;
}) {
  const texture = useMemo(() => getGlowTexture(), []);
  return (
    <sprite
      position={[...position]}
      scale={[scale, scale, scale]}
      material={surfaces.sprite({
        map: texture,
        color,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: AdditiveBlending,
        fog: false,
        toneMapped: false,
      })}
    />
  );
}

/** A lamp on a post, with a halo and a pool of warm light on the snow. */
export function LanternPost({
  color = "#f4bd4f",
  height = 1.5,
  light = true,
}: {
  color?: string;
  height?: number;
  light?: boolean;
}) {
  return (
    <group>
      <mesh
        position={[0, height / 2, 0]}
        castShadow
        geometry={shapes.cylinder(0.035, 0.055, height, 7)}
        material={surfaces.standard({ color: "#69482f", roughness: 0.9 })}
      />
      <mesh
        position={[0, height - 0.02, 0]}
        castShadow
        geometry={shapes.box(0.3, 0.38, 0.3)}
        material={surfaces.standard({ color, emissive: color, emissiveIntensity: 2.1, roughness: 0.4 })}
      />
      <mesh
        position={[0, height + 0.22, 0]}
        rotation={[0, Math.PI / 4, 0]}
        castShadow
        geometry={shapes.cone(0.27, 0.25, 4)}
        material={surfaces.standard({ color: "#31576a", roughness: 0.75 })}
      />
      <mesh
        position={[0, height + 0.3, 0]}
        rotation={[0, Math.PI / 4, 0]}
        scale={[0.9, 0.34, 0.9]}
        geometry={shapes.cone(0.26, 0.24, 4)}
        material={surfaces.standard({ color: "#eef4f9", roughness: 1 })}
      />
      <Glow position={[0, height, 0]} color={color} scale={1.35} opacity={0.5} />
      {light ? <PooledLight position={[0, height - 0.1, 0]} color={color} intensity={2.2} distance={5.6} /> : null}
    </group>
  );
}

const PINE_GREENS = ["#39715c", "#2f6654", "#417a63", "#2b5c4c"] as const;
/** Where each tier of a little pine sits, and how big it is. */
const PINE_TIERS = [0.95, 1.48, 1.92];

/**
 * Small snow-laden pine, for filling out a clearing edge.
 *
 * The three tiers are one instanced cone rather than three cones: they are the
 * same shape at three sizes, so a unit cone scaled per instance draws all of
 * them at once. Whole pines cannot be batched together — each rises on its own
 * delay inside its own `RisingPiece`.
 */
export function LittlePine({ scale = 1, tint = 0 }: { scale?: number; tint?: number }) {
  const tiers = useMemo<PropInstance[]>(
    () => PINE_TIERS.map((y, index) => ({
      position: [0, y, 0],
      scale: [0.72 - index * 0.13, 1.15 - index * 0.12, 0.72 - index * 0.13],
      color: PINE_GREENS[(index + tint) % PINE_GREENS.length],
    })),
    [tint],
  );
  const caps = useMemo<PropInstance[]>(
    () => PINE_TIERS.map((y, index) => ({
      position: [0, y + 0.2, 0],
      scale: [0.66 - index * 0.12, 0.22, 0.66 - index * 0.12],
    })),
    [],
  );

  return (
    <group scale={scale}>
      <mesh
        position={[0, 0.55, 0]}
        castShadow
        geometry={shapes.cylinder(0.12, 0.17, 1.1, 7)}
        material={surfaces.standard({ color: "#72513b", roughness: 1 })}
      />
      {/* White base material, so each instance's own colour comes through
          exactly — three.js multiplies the instance colour into it. */}
      <RepeatedProp
        geometry={shapes.cone(1, 1, 8)}
        surface={{ roughness: 0.95, flatShading: true }}
        instances={tiers}
        castShadow
      />
      <RepeatedProp
        geometry={shapes.cone(1, 1, 8)}
        surface={{ color: "#e9f0f6", roughness: 1, flatShading: true }}
        instances={caps}
      />
    </group>
  );
}

/**
 * The floor of a place: a slab of packed snow, a swept inlay down the middle,
 * and a bank of drifted snow banked up around the rim so the platform meets the
 * world in snow rather than at a visible box edge.
 */
export function SnowPlatform({
  centre,
  size,
  revealedAt,
  inlay,
  gaps = [],
  color = "#e4ecf4",
}: {
  centre: [number, number];
  size: [number, number];
  revealedAt: number;
  /** Swept path across the slab: `[width, depth]` centred on the platform. */
  inlay?: [number, number];
  /** Doorways the snow bank has to leave clear: `[x, z, radius]`. */
  gaps?: readonly [number, number, number][];
  color?: string;
}) {
  const [x, z] = centre;
  const [width, depth] = size;

  // Thirty to forty mounds per place, all rising together on one delay — which
  // is exactly the case an instanced mesh is for. This was around 180 separate
  // meshes with the whole world open.
  const bank = useMemo<PropInstance[]>(() => {
    const mounds: PropInstance[] = [];
    const perimeter = 2 * (width + depth);
    // Spaced closer than they are long, so neighbours overlap into one drift
    // rather than standing apart as a string of beads.
    const count = Math.round(perimeter / 0.78);

    for (let index = 0; index < count; index += 1) {
      // Walk the rectangle's edge, then push each mound a little outwards.
      let along = (index / count) * perimeter;
      let px = 0;
      let pz = 0;
      let outX = 0;
      let outZ = 0;
      if (along < width) {
        px = x - width / 2 + along;
        pz = z - depth / 2;
        outZ = -1;
      } else if ((along -= width) < depth) {
        px = x + width / 2;
        pz = z - depth / 2 + along;
        outX = 1;
      } else if ((along -= depth) < width) {
        px = x + width / 2 - along;
        pz = z + depth / 2;
        outZ = 1;
      } else {
        along -= width;
        px = x - width / 2;
        pz = z + depth / 2 - along;
        outX = -1;
      }

      const jitter = noise(index * 3.1);
      const blocked = gaps.some(([gapX, gapZ, radius]) => Math.hypot(px - gapX, pz - gapZ) < radius);
      if (blocked) continue;

      // Long axis along the edge: a bank is a ridge shouldered up beside the
      // platform, and a mound turned across it reads as a snowball.
      const alongEdge = outZ !== 0 ? 0 : Math.PI / 2;
      mounds.push({
        position: [px + outX * (0.12 + jitter * 0.22), 0.02, pz + outZ * (0.12 + jitter * 0.22)],
        scale: [0.85 + jitter * 0.45, 0.2 + noise(index * 5.7) * 0.22, 0.42 + noise(index * 2.3) * 0.22],
        rotation: alongEdge + (noise(index * 7.9) - 0.5) * 0.5,
        color: index % 3 ? "#eef4f9" : "#e6eef6",
      });
    }
    return mounds;
  }, [depth, gaps, width, x, z]);

  return (
    <>
      <RisingPiece position={[x, -0.14, z]} delay={0} revealedAt={revealedAt} puff={width * 0.55}>
        <mesh receiveShadow geometry={shapes.box(width, 0.3, depth)} material={surfaces.standard({ color, roughness: 1 })} />
      </RisingPiece>
      <RisingPiece position={[x, 0.005, z]} delay={0.08} revealedAt={revealedAt}>
        <group>
          {/* Not shadow casters: a bank a quarter of a metre high throws a
              sliver beside itself, and there are 250 of them with every
              place open. */}
          <RepeatedProp
            geometry={shapes.sphere(1, 16, 10)}
            surface={{ roughness: 0.98 }}
            instances={bank}
            receiveShadow
          />
        </group>
      </RisingPiece>
      {inlay ? (
        <RisingPiece position={[x, 0.025, z]} delay={0.16} revealedAt={revealedAt}>
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            receiveShadow
            geometry={shapes.plane(inlay[0], inlay[1])}
            material={surfaces.standard({ color: "#ded9cd", roughness: 1 })}
          />
        </RisingPiece>
      ) : null}
    </>
  );
}

/** A fire that actually lights its surroundings, with embers lifting off it. */
export function Brazier({ color = "#ff9a45", scale = 1 }: { color?: string; scale?: number }) {
  const flame = useRef<Group>(null);
  const embers = useRef<Group>(null);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    if (flame.current) {
      const flicker = 0.86 + Math.sin(time * 9.1) * 0.08 + Math.sin(time * 3.7) * 0.06;
      flame.current.scale.set(flicker, 1.05 + Math.sin(time * 7.3) * 0.16, flicker);
      flame.current.rotation.y = Math.sin(time * 1.6) * 0.3;
    }
    embers.current?.children.forEach((ember, index) => {
      const rise = ((time * 0.55 + index * 0.37) % 1);
      ember.position.y = 0.5 + rise * 1.5;
      ember.position.x = Math.sin(time * 1.7 + index * 2.1) * (0.08 + rise * 0.28);
      ember.position.z = Math.cos(time * 1.3 + index) * (0.06 + rise * 0.22);
      const size = (1 - rise) * 0.035;
      ember.scale.setScalar(Math.max(0.001, size));
    });
  });

  return (
    <group scale={scale}>
      {[0, 1, 2].map((index) => {
        const angle = (index / 3) * Math.PI * 2;
        return (
          <mesh
            key={index}
            position={[Math.cos(angle) * 0.26, 0.28, Math.sin(angle) * 0.26]}
            rotation={[0, -angle, 0.22]}
            castShadow
            geometry={shapes.cylinder(0.05, 0.06, 0.66, 6)}
            material={surfaces.standard({ color: "#6d5140", roughness: 0.96 })}
          />
        );
      })}
      <mesh
        position={[0, 0.5, 0]}
        castShadow
        geometry={shapes.cylinder(0.38, 0.3, 0.24, 12)}
        material={surfaces.standard({ color: "#5b6670", metalness: 0.42, roughness: 0.55 })}
      />
      {[0, 1, 2, 3].map((index) => (
        <mesh
          key={index}
          position={[0, 0.6, 0]}
          rotation={[0.4, index * 0.9, 0.3]}
          castShadow
          geometry={shapes.cylinder(0.035, 0.045, 0.56, 5)}
          material={surfaces.standard({ color: "#4a3527", roughness: 1 })}
        />
      ))}
      <group ref={flame} position={[0, 0.66, 0]}>
        <mesh
          geometry={shapes.cone(0.24, 0.62, 8)}
          material={surfaces.standard({
            color,
            emissive: color,
            emissiveIntensity: 2.6,
            roughness: 0.4,
            transparent: true,
            opacity: 0.92,
          })}
        />
        <mesh
          position={[0, -0.06, 0]}
          geometry={shapes.cone(0.15, 0.4, 8)}
          material={surfaces.standard({
            color: "#ffe9a8",
            emissive: "#ffe9a8",
            emissiveIntensity: 2.9,
            roughness: 0.3,
          })}
        />
      </group>
      {/* Each ember flies its own path, so they stay separate meshes — the frame
          callback above moves all six every frame. */}
      <group ref={embers}>
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <mesh
            key={index}
            geometry={shapes.sphere(1, 5, 4)}
            material={surfaces.basic({
              color: "#ffbe6a",
              transparent: true,
              opacity: 0.85,
              fog: false,
              toneMapped: false,
            })}
          />
        ))}
      </group>
      <Glow position={[0, 0.7, 0]} color={color} scale={2.6} opacity={0.55} />
      <PooledLight position={[0, 0.85, 0]} color={color} intensity={4.2} distance={7.5} />
    </group>
  );
}

/** A string of little flags, sagging between two posts. */
export function Bunting({
  from,
  to,
  colors,
  sag = 0.55,
  count = 11,
}: {
  from: Vec3;
  to: Vec3;
  colors: readonly string[];
  sag?: number;
  count?: number;
}) {
  const angle = Math.atan2(to[0] - from[0], to[2] - from[2]);
  const length = Math.hypot(to[0] - from[0], to[2] - from[2]);

  // Flipped point-down: a cone's apex is at the top by default, which hangs each
  // flag off a single point and reads as confetti in mid-air. The whole string
  // hangs well above anything its shadows would land on, so it stays out of the
  // shadow pass — a dozen flags per string adds up.
  const flags = useMemo<PropInstance[]>(
    () => Array.from({ length: count }, (_, index) => {
      const t = (index + 0.5) / count;
      const dip = Math.sin(t * Math.PI) * sag;
      return {
        position: [
          from[0] + (to[0] - from[0]) * t,
          from[1] + (to[1] - from[1]) * t - dip - 0.15,
          from[2] + (to[2] - from[2]) * t,
        ],
        rotation: [0, angle, Math.PI + Math.cos(t * Math.PI) * 0.4],
        color: colors[index % colors.length],
      };
    }),
    [angle, colors, count, from, sag, to],
  );

  return (
    <group>
      {/* The line itself: two straight runs meeting at the low point read as a
          sag from any distance the child will actually see it from.

          The yaw is `angle + π/2`, not `angle`. A cylinder stands up its own Y,
          so laying it down costs a quarter turn about Z first — and that turn
          leaves it along X, a quarter turn away from where `angle` measures
          from. Without the correction every string in the world hung at right
          angles to its own flags, which reads as a stray pole rather than as a
          mistake, and so sat there through four places. */}
      {[0, 1].map((half) => {
        const midY = (from[1] + to[1]) / 2 - sag;
        const startY = half ? midY : from[1];
        const endY = half ? to[1] : midY;
        return (
          <mesh
            key={half}
            position={[
              from[0] + (to[0] - from[0]) * (half ? 0.75 : 0.25),
              (startY + endY) / 2,
              from[2] + (to[2] - from[2]) * (half ? 0.75 : 0.25),
            ]}
            rotation={[0, angle + Math.PI / 2, Math.atan2(endY - startY, length / 2) + Math.PI / 2]}
            geometry={shapes.cylinder(0.019, 0.019, Math.hypot(length / 2, endY - startY), 4)}
            material={surfaces.standard({ color: "#6b5a47", roughness: 1 })}
          />
        );
      })}
      <RepeatedProp
        geometry={shapes.cone(0.13, 0.3, 3)}
        surface={{ roughness: 0.9, side: DoubleSide }}
        instances={flags}
      />
    </group>
  );
}

/**
 * A sled, left tipped up against whatever was nearest. Lives here rather than
 * in the overlook because the slopes are full of them.
 */
export function Sled() {
  return (
    <group rotation={[0, 0, -0.5]}>
      <mesh
        position={[0, 0.24, 0]}
        castShadow
        receiveShadow
        geometry={shapes.box(0.62, 0.07, 1.2)}
        material={surfaces.standard({ color: "#a4643c", roughness: 0.92 })}
      />
      {[-0.24, 0.24].map((x) => (
        <mesh
          key={x}
          position={[x, 0.13, 0]}
          castShadow
          geometry={shapes.box(0.07, 0.16, 1.24)}
          material={surfaces.standard({ color: "#d1462f", roughness: 0.86 })}
        />
      ))}
      <mesh
        position={[0, 0.42, -0.5]}
        rotation={[0.5, 0, 0]}
        castShadow
        geometry={shapes.cylinder(0.03, 0.03, 0.6, 6)}
        material={surfaces.standard({ color: "#cbbb97", roughness: 1 })}
      />
    </group>
  );
}

/** Plank bench on log legs, with snow settled along the seat. */
export function SnowBench({ length = 1.7, snow = true }: { length?: number; snow?: boolean }) {
  return (
    <group>
      <mesh
        position={[0, 0.44, 0]}
        castShadow
        receiveShadow
        geometry={shapes.box(length, 0.11, 0.44)}
        material={surfaces.standard({ color: "#8b6647", roughness: 0.94 })}
      />
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * (length / 2 - 0.18), 0.22, 0]}
          castShadow
          geometry={shapes.cylinder(0.11, 0.12, 0.44, 8)}
          material={surfaces.standard({ color: "#6f5138", roughness: 0.98 })}
        />
      ))}
      {snow ? (
        <mesh
          position={[0, 0.52, 0]}
          scale={[length * 0.47, 0.06, 0.24]}
          geometry={shapes.sphere(1, 14, 8)}
          material={surfaces.standard({ color: "#eef4f9", roughness: 1 })}
        />
      ) : null}
    </group>
  );
}

/**
 * Slatted crate, snow-capped. Stacks well and reads as somebody's cargo.
 *
 * Not instanced: the crates in a place each rise on their own delay, in their
 * own `RisingPiece`, and only two slats repeat within one crate.
 */
export function Crate({ size = 0.6, color = "#9a7048" }: { size?: number; color?: string }) {
  return (
    <group>
      <mesh
        position={[0, size / 2, 0]}
        castShadow
        receiveShadow
        geometry={shapes.box(size, size, size * 0.9)}
        material={surfaces.standard({ color, roughness: 0.95 })}
      />
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[0, size / 2, side * size * 0.46]}
          geometry={shapes.box(size * 1.02, size * 0.14, 0.02)}
          material={surfaces.standard({ color: "#7a5637", roughness: 1 })}
        />
      ))}
      <mesh
        position={[0, size + 0.02, 0]}
        scale={[size * 0.5, size * 0.1, size * 0.46]}
        geometry={shapes.sphere(1, 12, 8)}
        material={surfaces.standard({ color: "#eef4f9", roughness: 1 })}
      />
    </group>
  );
}

/**
 * Stacked firewood: rows of logs, optionally with snow settled over the top.
 *
 * Three near-identical woodpiles were hand-rolled — one beside the cottages, one
 * under the lodge's eave, one beside the bake-oven — so they are one kit prop
 * now, and one instanced mesh rather than nine log meshes each.
 */
export interface FirewoodRow {
  y: number;
  count: number;
}

const FIREWOOD_STACK: readonly FirewoodRow[] = [
  { y: 0.13, count: 4 },
  { y: 0.35, count: 3 },
  { y: 0.56, count: 2 },
];

export function Firewood({
  rows = FIREWOOD_STACK,
  length = 0.92,
  segments = 9,
  snow = false,
}: {
  rows?: readonly FirewoodRow[];
  length?: number;
  segments?: number;
  snow?: boolean;
}) {
  const logs = useMemo<PropInstance[]>(
    () => rows.flatMap((row) =>
      Array.from({ length: row.count }, (_, index) => ({
        position: [(index - (row.count - 1) / 2) * 0.23, row.y, 0] as [number, number, number],
        rotation: [Math.PI / 2, 0, 0] as [number, number, number],
        color: index % 2 ? "#8a6a4c" : "#775a41",
      })),
    ),
    [rows],
  );

  return (
    <group>
      <RepeatedProp
        geometry={shapes.cylinder(0.105, 0.105, length, segments)}
        surface={{ roughness: 0.98 }}
        instances={logs}
        castShadow
        receiveShadow
      />
      {snow ? (
        <mesh
          position={[0, 0.68, 0]}
          scale={[0.28, 0.09, 0.5]}
          castShadow
          geometry={shapes.sphere(1, 12, 8)}
          material={surfaces.standard({ color: "#ecf2f8", roughness: 1 })}
        />
      ) : null}
    </group>
  );
}

/**
 * Frozen water: a glassy sheet with a paler rim of shore ice and a couple of
 * pressure cracks caught in the light.
 */
export function IceSheet({ radius = 1.4, squash = 1, color = "#79c8de" }: {
  radius?: number;
  squash?: number;
  color?: string;
}) {
  return (
    <group>
      <mesh
        scale={[squash, 0.16, 1]}
        castShadow
        receiveShadow
        geometry={shapes.cylinder(radius, radius * 0.97, 0.24, 26)}
        material={surfaces.standard({ color, metalness: 0.06, roughness: 0.28 })}
      />
      {/* A skim of paler ice over the deep colour, kept thin enough that the
          water underneath still shows through. */}
      <mesh
        position={[0, 0.1, 0]}
        scale={[squash * 0.92, 0.08, 0.92]}
        geometry={shapes.cylinder(radius, radius, 0.12, 26)}
        material={surfaces.standard({
          color: "#dcecf5",
          transparent: true,
          opacity: 0.34,
          roughness: 0.14,
          metalness: 0.05,
        })}
      />
      {[0.4, -1.1, 2.3].map((angle, index) => (
        <mesh
          key={angle}
          position={[Math.cos(angle) * radius * squash * 0.35, 0.135, Math.sin(angle) * radius * 0.35]}
          rotation={[-Math.PI / 2, 0, angle]}
          geometry={shapes.plane(radius * (1.1 - index * 0.22), 0.035)}
          material={surfaces.basic({ color: "#ffffff", transparent: true, opacity: 0.4, depthWrite: false })}
        />
      ))}
    </group>
  );
}
