import { useMemo, useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  MathUtils,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
} from "three";
import type { Vec3 } from "../../game/types";
import { PooledLight } from "../../rendering/PointLightPool";
import { getGlowTexture } from "../../rendering/proceduralTextures";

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
 * A piece of scenery pushing itself up out of the snow.
 *
 * It overshoots slightly and settles, unwinds a little spin on the way up, and
 * throws a ring of disturbed snow outwards as it lands — the three things that
 * separate "rose out of the ground" from "faded in".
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
  const settled = useRef(false);

  useFrame(() => {
    const piece = group.current;
    if (!piece || settled.current) return;
    const elapsed = Math.max(0, (Date.now() - revealedAt) / 1000 - delay);
    const progress = Math.min(1, elapsed / 0.85);
    const eased = 1 - (1 - progress) ** 3;
    // A breath of overshoot at the top of the push, gone by the time it rests.
    const overshoot = Math.sin(progress * Math.PI) * 0.08;

    piece.position.y = position[1] - (1 - eased) * 1.8;
    piece.scale.set(
      0.72 + eased * 0.28 + overshoot,
      Math.max(0.05, eased * (1 + overshoot)),
      0.72 + eased * 0.28 + overshoot,
    );
    piece.rotation.y = (1 - eased) * spin;

    if (ring.current) {
      const life = MathUtils.clamp((elapsed - 0.42) / 0.8, 0, 1);
      ring.current.visible = life > 0 && life < 1;
      const spread = puff * (0.35 + life * 1.7);
      ring.current.scale.set(spread, spread, spread);
      (ring.current.material as MeshBasicMaterial).opacity = (1 - life) * 0.45;
    }

    // Nothing here moves again once the piece has landed and the puff has gone.
    if (elapsed > 1.7) {
      piece.position.y = position[1];
      piece.scale.set(1, 1, 1);
      piece.rotation.y = 0;
      if (ring.current) ring.current.visible = false;
      settled.current = true;
    }
  });

  return (
    <>
      <group ref={group} position={position} scale={0.05}>{children}</group>
      {puff > 0 ? (
        <mesh
          ref={ring}
          position={[position[0], position[1] + 0.06, position[2]]}
          rotation={[-Math.PI / 2, 0, 0]}
          visible={false}
        >
          <ringGeometry args={[0.5, 1, 26]} />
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
    <sprite position={[...position]} scale={[scale, scale, scale]}>
      <spriteMaterial
        map={texture}
        color={color}
        transparent
        opacity={opacity}
        depthWrite={false}
        blending={AdditiveBlending}
        fog={false}
        toneMapped={false}
      />
    </sprite>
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
      <mesh position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.055, height, 7]} />
        <meshStandardMaterial color="#69482f" roughness={0.9} />
      </mesh>
      <mesh position={[0, height - 0.02, 0]} castShadow>
        <boxGeometry args={[0.3, 0.38, 0.3]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.1} roughness={0.4} />
      </mesh>
      <mesh position={[0, height + 0.22, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.27, 0.25, 4]} />
        <meshStandardMaterial color="#31576a" roughness={0.75} />
      </mesh>
      <mesh position={[0, height + 0.3, 0]} rotation={[0, Math.PI / 4, 0]} scale={[0.9, 0.34, 0.9]}>
        <coneGeometry args={[0.26, 0.24, 4]} />
        <meshStandardMaterial color="#eef4f9" roughness={1} />
      </mesh>
      <Glow position={[0, height, 0]} color={color} scale={1.35} opacity={0.5} />
      {light ? <PooledLight position={[0, height - 0.1, 0]} color={color} intensity={2.2} distance={5.6} /> : null}
    </group>
  );
}

/** Small snow-laden pine, for filling out a clearing edge. */
export function LittlePine({ scale = 1, tint = 0 }: { scale?: number; tint?: number }) {
  const greens = ["#39715c", "#2f6654", "#417a63", "#2b5c4c"];
  return (
    <group scale={scale}>
      <mesh position={[0, 0.55, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.17, 1.1, 7]} />
        <meshStandardMaterial color="#72513b" roughness={1} />
      </mesh>
      {[0.95, 1.48, 1.92].map((y, index) => (
        <group key={y}>
          <mesh position={[0, y, 0]} castShadow>
            <coneGeometry args={[0.72 - index * 0.13, 1.15 - index * 0.12, 8]} />
            <meshStandardMaterial color={greens[(index + tint) % greens.length]} roughness={0.95} flatShading />
          </mesh>
          <mesh position={[0, y + 0.2, 0]} scale={[1, 0.22, 1]}>
            <coneGeometry args={[0.66 - index * 0.12, 1, 8]} />
            <meshStandardMaterial color="#e9f0f6" roughness={1} flatShading />
          </mesh>
        </group>
      ))}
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

  const bank = useMemo(() => {
    const mounds: { position: [number, number, number]; scale: [number, number, number]; rotation: number }[] = [];
    const perimeter = 2 * (width + depth);
    const count = Math.round(perimeter / 1.05);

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

      mounds.push({
        position: [px + outX * (0.1 + jitter * 0.2), 0.02, pz + outZ * (0.1 + jitter * 0.2)],
        scale: [0.62 + jitter * 0.55, 0.26 + noise(index * 5.7) * 0.24, 0.5 + noise(index * 2.3) * 0.4],
        rotation: noise(index * 7.9) * Math.PI,
      });
    }
    return mounds;
  }, [depth, gaps, width, x, z]);

  return (
    <>
      <RisingPiece position={[x, -0.14, z]} delay={0} revealedAt={revealedAt} puff={width * 0.55}>
        <mesh receiveShadow>
          <boxGeometry args={[width, 0.3, depth]} />
          <meshStandardMaterial color={color} roughness={1} />
        </mesh>
      </RisingPiece>
      <RisingPiece position={[x, 0.005, z]} delay={0.08} revealedAt={revealedAt}>
        <group>
          {bank.map((mound, index) => (
            <mesh
              key={index}
              position={mound.position}
              rotation={[0, mound.rotation, 0]}
              scale={mound.scale}
              castShadow
              receiveShadow
            >
              <sphereGeometry args={[1, 12, 8]} />
              <meshStandardMaterial color={index % 3 ? "#eef4f9" : "#e6eef6"} roughness={0.98} />
            </mesh>
          ))}
        </group>
      </RisingPiece>
      {inlay ? (
        <RisingPiece position={[x, 0.025, z]} delay={0.16} revealedAt={revealedAt}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={inlay} />
            <meshStandardMaterial color="#ded9cd" roughness={1} />
          </mesh>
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
          <mesh key={index} position={[Math.cos(angle) * 0.26, 0.28, Math.sin(angle) * 0.26]} rotation={[0, -angle, 0.22]} castShadow>
            <cylinderGeometry args={[0.05, 0.06, 0.66, 6]} />
            <meshStandardMaterial color="#6d5140" roughness={0.96} />
          </mesh>
        );
      })}
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.38, 0.3, 0.24, 12]} />
        <meshStandardMaterial color="#5b6670" metalness={0.42} roughness={0.55} />
      </mesh>
      {[0, 1, 2, 3].map((index) => (
        <mesh key={index} position={[0, 0.6, 0]} rotation={[0.4, index * 0.9, 0.3]} castShadow>
          <cylinderGeometry args={[0.035, 0.045, 0.56, 5]} />
          <meshStandardMaterial color="#4a3527" roughness={1} />
        </mesh>
      ))}
      <group ref={flame} position={[0, 0.66, 0]}>
        <mesh>
          <coneGeometry args={[0.24, 0.62, 8]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.6} roughness={0.4} transparent opacity={0.92} />
        </mesh>
        <mesh position={[0, -0.06, 0]}>
          <coneGeometry args={[0.15, 0.4, 8]} />
          <meshStandardMaterial color="#ffe9a8" emissive="#ffe9a8" emissiveIntensity={2.9} roughness={0.3} />
        </mesh>
      </group>
      <group ref={embers}>
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <mesh key={index}>
            <sphereGeometry args={[1, 5, 4]} />
            <meshBasicMaterial color="#ffbe6a" transparent opacity={0.85} fog={false} toneMapped={false} />
          </mesh>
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
  const flags = useMemo(
    () => Array.from({ length: count }, (_, index) => {
      const t = (index + 0.5) / count;
      const dip = Math.sin(t * Math.PI) * sag;
      return {
        position: [
          from[0] + (to[0] - from[0]) * t,
          from[1] + (to[1] - from[1]) * t - dip,
          from[2] + (to[2] - from[2]) * t,
        ] as [number, number, number],
        tilt: Math.cos(t * Math.PI) * 0.4,
        color: colors[index % colors.length],
      };
    }),
    [colors, count, from, sag, to],
  );

  const angle = Math.atan2(to[0] - from[0], to[2] - from[2]);
  const length = Math.hypot(to[0] - from[0], to[2] - from[2]);

  return (
    <group>
      {/* The line itself: two straight runs meeting at the low point read as a
          sag from any distance the child will actually see it from. */}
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
            rotation={[0, angle, Math.atan2(endY - startY, length / 2) + Math.PI / 2]}
          >
            <cylinderGeometry args={[0.019, 0.019, Math.hypot(length / 2, endY - startY), 4]} />
            <meshStandardMaterial color="#6b5a47" roughness={1} />
          </mesh>
        );
      })}
      {/* Flipped point-down: a cone's apex is at the top by default, which hangs
          each flag off a single point and reads as confetti in mid-air. */}
      {/* Flags hang well above anything their shadows would land on, so they
          stay out of the shadow pass — eleven of them per string adds up. */}
      {flags.map((flag, index) => (
        <mesh
          key={index}
          position={[flag.position[0], flag.position[1] - 0.15, flag.position[2]]}
          rotation={[0, angle, Math.PI + flag.tilt]}
        >
          <coneGeometry args={[0.13, 0.3, 3]} />
          <meshStandardMaterial color={flag.color} roughness={0.9} side={2} />
        </mesh>
      ))}
    </group>
  );
}

/** Plank bench on log legs, with snow settled along the seat. */
export function SnowBench({ length = 1.7, snow = true }: { length?: number; snow?: boolean }) {
  return (
    <group>
      <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
        <boxGeometry args={[length, 0.11, 0.44]} />
        <meshStandardMaterial color="#8b6647" roughness={0.94} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (length / 2 - 0.18), 0.22, 0]} castShadow>
          <cylinderGeometry args={[0.11, 0.12, 0.44, 8]} />
          <meshStandardMaterial color="#6f5138" roughness={0.98} />
        </mesh>
      ))}
      {snow ? (
        <mesh position={[0, 0.52, 0]} scale={[length * 0.47, 0.06, 0.24]}>
          <sphereGeometry args={[1, 14, 8]} />
          <meshStandardMaterial color="#eef4f9" roughness={1} />
        </mesh>
      ) : null}
    </group>
  );
}

/** Slatted crate, snow-capped. Stacks well and reads as somebody's cargo. */
export function Crate({ size = 0.6, color = "#9a7048" }: { size?: number; color?: string }) {
  return (
    <group>
      <mesh position={[0, size / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[size, size, size * 0.9]} />
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[0, size / 2, side * size * 0.46]}>
          <boxGeometry args={[size * 1.02, size * 0.14, 0.02]} />
          <meshStandardMaterial color="#7a5637" roughness={1} />
        </mesh>
      ))}
      <mesh position={[0, size + 0.02, 0]} scale={[size * 0.5, size * 0.1, size * 0.46]}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshStandardMaterial color="#eef4f9" roughness={1} />
      </mesh>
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
      <mesh scale={[squash, 0.16, 1]} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius * 0.97, 0.24, 26]} />
        <meshStandardMaterial color={color} metalness={0.06} roughness={0.28} />
      </mesh>
      {/* A skim of paler ice over the deep colour, kept thin enough that the
          water underneath still shows through. */}
      <mesh position={[0, 0.1, 0]} scale={[squash * 0.92, 0.08, 0.92]}>
        <cylinderGeometry args={[radius, radius, 0.12, 26]} />
        <meshStandardMaterial color="#dcecf5" transparent opacity={0.34} roughness={0.14} metalness={0.05} />
      </mesh>
      {[0.4, -1.1, 2.3].map((angle, index) => (
        <mesh
          key={angle}
          position={[Math.cos(angle) * radius * squash * 0.35, 0.135, Math.sin(angle) * radius * 0.35]}
          rotation={[-Math.PI / 2, 0, angle]}
        >
          <planeGeometry args={[radius * (1.1 - index * 0.22), 0.035]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.4} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}
