import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import type { Group } from "three";
import type { VillageSegmentState } from "../../../game/types";
import { PooledLight } from "../../../rendering/PointLightPool";
import { getSmokeTexture } from "../../../rendering/proceduralTextures";
import {
  Bunting,
  Crate,
  Glow,
  LanternPost,
  LittlePine,
  RisingPiece,
  SnowBench,
  SnowPlatform,
} from "../segmentKit";

/**
 * The hollow: the one place in the village that is warm. Everything is built
 * around the bake-oven's open mouth, so the light in here is orange and comes
 * from below rather than from the low winter sun.
 */

const LANTERN_COLORS = ["#ff9a4d", "#ffd07a", "#e2685c", "#ffe2a8"] as const;

function OvenSmoke() {
  const group = useRef<Group>(null);
  const texture = useMemo(() => getSmokeTexture(), []);

  useFrame(({ clock }) => {
    group.current?.children.forEach((puff, index) => {
      const rise = (clock.elapsedTime * 0.24 + index * 0.33) % 2;
      const life = rise / 2;
      puff.position.y = rise;
      puff.position.x = Math.sin(clock.elapsedTime * 0.4 + index * 1.6) * (0.06 + rise * 0.16);
      const size = 0.26 + life * 0.75;
      puff.scale.set(size, size, size);
      (puff as unknown as { material: { opacity: number } }).material.opacity =
        Math.sin(Math.min(1, life * 3) * Math.PI * 0.5) * (1 - life) * 0.7;
    });
  });

  return (
    <group ref={group} position={[0, 0, 0]}>
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <sprite key={index}>
          <spriteMaterial map={texture} transparent depthWrite={false} opacity={0} fog />
        </sprite>
      ))}
    </group>
  );
}

/** Stone bake-oven: a domed hearth with a glowing arch and a fat chimney. */
function BakeOven() {
  const fire = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (!fire.current) return;
    const flicker = 0.9 + Math.sin(clock.elapsedTime * 8.2) * 0.07 + Math.sin(clock.elapsedTime * 3.1) * 0.05;
    fire.current.scale.set(flicker, flicker * 1.05, flicker);
  });

  return (
    <group>
      {/* Stone base course. */}
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.1, 0.84, 2.3]} />
        <meshStandardMaterial color="#8e8377" roughness={1} />
      </mesh>
      {Array.from({ length: 7 }, (_, index) => (
        <mesh key={index} position={[-1.3 + index * 0.44, 0.2 + (index % 2) * 0.06, 1.17]} rotation={[0, index * 0.4, 0]} scale={[0.26, 0.2, 0.14]} castShadow>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={index % 2 ? "#9a9084" : "#a8a094"} roughness={1} />
        </mesh>
      ))}
      {/* Domed oven with its mouth cut into the front. */}
      <mesh position={[0, 0.86, 0]} scale={[1.32, 1, 1]} castShadow receiveShadow>
        <sphereGeometry args={[1.05, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#b6a08c" roughness={0.98} />
      </mesh>
      <mesh position={[0, 1.62, 0]} scale={[1.24, 0.28, 0.94]} castShadow>
        <sphereGeometry args={[1.02, 16, 10]} />
        <meshStandardMaterial color="#eef4f9" roughness={1} />
      </mesh>
      <group position={[0, 0.98, 1.02]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.46, 0.46, 0.2, 14, 1, false, 0, Math.PI]} />
          <meshStandardMaterial color="#6f6459" roughness={1} side={2} />
        </mesh>
        <group ref={fire} position={[0, -0.06, -0.16]}>
          <mesh>
            <sphereGeometry args={[0.34, 12, 8]} />
            <meshStandardMaterial color="#ff8a2e" emissive="#ff7a1e" emissiveIntensity={3} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.06, 0.06]}>
            <sphereGeometry args={[0.22, 10, 7]} />
            <meshStandardMaterial color="#ffe9a8" emissive="#ffdf90" emissiveIntensity={3.2} roughness={0.3} />
          </mesh>
        </group>
        <Glow position={[0, 0, 0.24]} color="#ff9a4d" scale={2.6} opacity={0.6} />
        <PooledLight position={[0, 0.1, 0.5]} color="#ff9a4d" intensity={6} distance={9.5} />
      </group>
      {/* Chimney and its smoke. */}
      <mesh position={[0, 2.1, -0.6]} castShadow>
        <boxGeometry args={[0.56, 1.3, 0.56]} />
        <meshStandardMaterial color="#9a8b7c" roughness={1} />
      </mesh>
      <mesh position={[0, 2.8, -0.6]} scale={[0.66, 0.24, 0.66]} castShadow>
        <sphereGeometry args={[0.5, 12, 8]} />
        <meshStandardMaterial color="#eef4f9" roughness={1} />
      </mesh>
      <group position={[0, 2.9, -0.6]}><OvenSmoke /></group>
      {/* Bread peel leaning against the side, loaves on the ledge. */}
      <mesh position={[1.72, 1.05, 0.4]} rotation={[0, 0, -0.24]} castShadow>
        <cylinderGeometry args={[0.035, 0.04, 2, 6]} />
        <meshStandardMaterial color="#b1855c" roughness={0.96} />
      </mesh>
      <mesh position={[1.46, 2.02, 0.4]} rotation={[0, 0, -0.24]} scale={[1, 1, 0.16]} castShadow>
        <cylinderGeometry args={[0.24, 0.24, 0.34, 10]} />
        <meshStandardMaterial color="#a8794f" roughness={0.96} />
      </mesh>
      {[-0.7, -0.25, 0.2].map((x, index) => (
        <mesh key={x} position={[x, 0.92, 1.14]} rotation={[0, index * 0.4, 0]} scale={[1.5, 0.72, 0.9]} castShadow>
          <sphereGeometry args={[0.16, 10, 7]} />
          <meshStandardMaterial color={index % 2 ? "#d9a464" : "#c68d4f"} roughness={0.94} />
        </mesh>
      ))}
    </group>
  );
}

/** Cocoa pot on a tripod over coals, steaming gently. */
function CocoaPot() {
  const steam = useRef<Group>(null);
  const texture = useMemo(() => getSmokeTexture(), []);

  useFrame(({ clock }) => {
    steam.current?.children.forEach((puff, index) => {
      const rise = (clock.elapsedTime * 0.42 + index * 0.4) % 1.2;
      const life = rise / 1.2;
      puff.position.y = 0.9 + rise * 0.9;
      puff.position.x = Math.sin(clock.elapsedTime * 1.1 + index * 2) * 0.1 * (1 + rise);
      const size = 0.12 + life * 0.34;
      puff.scale.set(size, size, size);
      (puff as unknown as { material: { opacity: number } }).material.opacity = (1 - life) * 0.42;
    });
  });

  return (
    <group>
      {[0, 1, 2].map((index) => {
        const angle = (index / 3) * Math.PI * 2;
        return (
          <mesh key={index} position={[Math.cos(angle) * 0.3, 0.45, Math.sin(angle) * 0.3]} rotation={[0, -angle, 0.26]} castShadow>
            <cylinderGeometry args={[0.035, 0.045, 1, 6]} />
            <meshStandardMaterial color="#4b4038" metalness={0.3} roughness={0.7} />
          </mesh>
        );
      })}
      <mesh position={[0, 0.68, 0]} castShadow>
        <cylinderGeometry args={[0.4, 0.34, 0.44, 16]} />
        <meshStandardMaterial color="#3f4a52" metalness={0.42} roughness={0.42} />
      </mesh>
      <mesh position={[0, 0.9, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.37, 18]} />
        <meshStandardMaterial color="#5b3520" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.9, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.4, 0.03, 6, 20]} />
        <meshStandardMaterial color="#6d7880" metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.02, 0]} rotation={[0, 0, 0]} castShadow>
        <torusGeometry args={[0.42, 0.022, 5, 20, Math.PI]} />
        <meshStandardMaterial color="#6d7880" metalness={0.5} roughness={0.35} />
      </mesh>
      {/* Coals under the pot. */}
      {[0, 1, 2, 3, 4].map((index) => {
        const angle = index * 1.31;
        return (
          <mesh key={index} position={[Math.cos(angle) * 0.16, 0.06, Math.sin(angle) * 0.16]} scale={0.09} castShadow>
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color="#ff7a3a" emissive="#ff6a25" emissiveIntensity={1.9} roughness={0.7} />
          </mesh>
        );
      })}
      <Glow position={[0, 0.12, 0]} color="#ff8a3d" scale={1.5} opacity={0.45} />
      <PooledLight position={[0, 0.3, 0]} color="#ff9a4d" intensity={2.4} distance={5} />
      <group ref={steam}>
        {[0, 1, 2, 3].map((index) => (
          <sprite key={index}>
            <spriteMaterial map={texture} transparent depthWrite={false} opacity={0} fog />
          </sprite>
        ))}
      </group>
    </group>
  );
}

/** Trestle table with a bench either side and something left out on top. */
function TrestleTable() {
  return (
    <group>
      <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.4, 0.09, 0.86]} />
        <meshStandardMaterial color="#a37b52" roughness={0.94} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 0.9, 0.24, 0]} rotation={[0, 0, side * 0.16]} castShadow>
            <boxGeometry args={[0.1, 0.5, 0.68]} />
            <meshStandardMaterial color="#7d5738" roughness={0.97} />
          </mesh>
          <group position={[0, 0, side * 0.86]} scale={0.82}><SnowBench length={2} snow={false} /></group>
        </group>
      ))}
      {/* Mugs somebody put down and did not come back for. */}
      {[-0.72, -0.3, 0.5].map((x, index) => (
        <group key={x} position={[x, 0.63, index % 2 ? 0.16 : -0.14]}>
          <mesh castShadow><cylinderGeometry args={[0.09, 0.08, 0.16, 10]} /><meshStandardMaterial color={index ? "#e8d7c2" : "#d7b48d"} roughness={0.7} /></mesh>
          <mesh position={[0, 0.082, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.075, 12]} /><meshStandardMaterial color="#5b3520" roughness={0.5} /></mesh>
          <mesh position={[0.1, 0, 0]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.045, 0.013, 5, 10]} /><meshStandardMaterial color={index ? "#e8d7c2" : "#d7b48d"} roughness={0.7} /></mesh>
        </group>
      ))}
    </group>
  );
}

export function EmberlightHollow({ segment }: { segment: VillageSegmentState }) {
  const at = segment.revealedAt;

  return (
    <group>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[3.6, 0.5, 6]} position={[-17.6, -0.48, -2.4]} friction={0.8} />
        <CuboidCollider args={[1.6, 1.4, 1.2]} position={[-19.5, 1.4, -2.4]} />
        <CuboidCollider args={[1.25, 0.4, 0.5]} position={[-17.2, 0.4, 1]} />
        <CuboidCollider args={[1.25, 0.4, 0.5]} position={[-17.4, 0.4, -5.8]} />
        {([[-15.2, -7.6], [-15.4, 2.8]] as const).map(([x, z]) => (
          <CuboidCollider key={`${x}-${z}`} args={[0.28, 1.15, 0.28]} position={[x, 1.15, z]} />
        ))}
      </RigidBody>

      <SnowPlatform
        centre={[-17.6, -2.4]}
        size={[7.2, 12]}
        revealedAt={at}
        gaps={[[-14, -2.4, 3.6]]}
        color="#e6e3e0"
      />

      {/* Trodden ground, warmed clear of snow around the oven. */}
      <RisingPiece position={[-17.9, 0.03, -2.4]} delay={0.14} revealedAt={at}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[3.1, 30]} />
          <meshStandardMaterial color="#cdbfa9" roughness={1} />
        </mesh>
      </RisingPiece>

      <RisingPiece position={[-19.5, 0, -2.4]} delay={0.3} revealedAt={at} spin={0.4} puff={3}>
        <group rotation={[0, Math.PI / 2, 0]}><BakeOven /></group>
      </RisingPiece>

      <RisingPiece position={[-16.6, 0, -2.2]} delay={0.46} revealedAt={at} puff={1.4}>
        <CocoaPot />
      </RisingPiece>

      <RisingPiece position={[-17.2, 0, 1]} delay={0.56} revealedAt={at} spin={-0.3} puff={2}>
        <group rotation={[0, 0.12, 0]}><TrestleTable /></group>
      </RisingPiece>
      <RisingPiece position={[-17.4, 0, -5.8]} delay={0.64} revealedAt={at} spin={0.3} puff={2}>
        <group rotation={[0, -0.18, 0]}><TrestleTable /></group>
      </RisingPiece>

      {/* Flour sacks and firewood, stacked where a baker would want them. */}
      {([[-19.8, -4.8, 0.62], [-19.4, -5.5, 0.48], [-19.9, 0.6, 0.56]] as const).map(([x, z, size], index) => (
        <RisingPiece key={`${x}-${z}`} position={[x, 0, z]} delay={0.72 + index * 0.07} revealedAt={at}>
          <group rotation={[0, index * 0.9, 0]}><Crate size={size} color="#b39a76" /></group>
        </RisingPiece>
      ))}
      <RisingPiece position={[-20.1, 0, -0.6]} delay={0.86} revealedAt={at}>
        <group rotation={[0, Math.PI / 2, 0]}>
          {[[0.13, 4], [0.35, 3], [0.56, 2]].map(([y, count]) =>
            Array.from({ length: count as number }, (_, index) => (
              <mesh key={`${y}-${index}`} position={[(index - ((count as number) - 1) / 2) * 0.23, y as number, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.105, 0.105, 0.92, 9]} />
                <meshStandardMaterial color={index % 2 ? "#8a6a4c" : "#775a41"} roughness={0.98} />
              </mesh>
            )),
          )}
        </group>
      </RisingPiece>

      {([[-15.2, -7.6, 0.86, 1], [-15.4, 2.8, 0.94, 2]] as const).map(([x, z, scale, tint], index) => (
        <RisingPiece key={`${x}-${z}`} position={[x, 0, z]} delay={0.9 + index * 0.08} revealedAt={at} spin={0.5} puff={1.4}>
          <LittlePine scale={scale} tint={tint} />
        </RisingPiece>
      ))}

      {([[-15.6, -5.4], [-15.8, 0.8], [-20.4, -6.4]] as const).map(([x, z], index) => (
        <RisingPiece key={`${x}-${z}`} position={[x, 0, z]} delay={1 + index * 0.08} revealedAt={at}>
          <LanternPost color={index % 2 ? "#ffd07a" : "#ff9a4d"} height={2} />
        </RisingPiece>
      ))}

      {/* Lantern strings over the tables, relative to the hollow's centre. */}
      <RisingPiece position={[-17.6, 0, -2.4]} delay={1.12} revealedAt={at}>
        <group>
          <Bunting from={[2, 2.3, -3]} to={[-2.8, 2.3, -4]} colors={LANTERN_COLORS} count={8} />
          <Bunting from={[2, 2.3, 3.4]} to={[-2.8, 2.3, 3.2]} colors={LANTERN_COLORS} count={8} />
        </group>
      </RisingPiece>
    </group>
  );
}
