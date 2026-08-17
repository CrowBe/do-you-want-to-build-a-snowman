import { CuboidCollider, RigidBody } from "@react-three/rapier";
import type { VillageSegmentState } from "../../../game/types";
import { PooledLight } from "../../../rendering/PointLightPool";
import {
  Brazier,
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
  return (
    <group>
      {Array.from({ length: count }, (_, index) => {
        const angle = index * 1.31;
        return (
          <mesh
            key={index}
            position={[Math.cos(angle) * 0.18, 0.22, Math.sin(angle) * 0.14]}
            rotation={[Math.sin(angle) * 0.22, angle, Math.cos(angle) * 0.26]}
            castShadow
          >
            <coneGeometry args={[0.022, 0.44 + (index % 3) * 0.12, 4]} />
            <meshStandardMaterial color={index % 3 ? color : "#8f9a6d"} roughness={1} />
          </mesh>
        );
      })}
    </group>
  );
}

/** The glade lodge: shuttered, lamplit, and clearly somebody's. */
function Lodge() {
  return (
    <group>
      <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.1, 2.1, 2.5]} />
        <meshStandardMaterial color="#e7c88e" roughness={0.92} />
      </mesh>
      {/* Log courses across the front, so it reads as timber not a painted box. */}
      {[0.42, 0.94, 1.46, 1.98].map((y) => (
        <mesh key={y} position={[0, y, -1.27]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.09, 0.09, 3.06, 6]} />
          <meshStandardMaterial color="#d8b87e" roughness={0.96} />
        </mesh>
      ))}
      <mesh position={[0, 2.5, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[2.25, 1.45, 4]} />
        <meshStandardMaterial color="#39715c" roughness={0.88} flatShading />
      </mesh>
      <mesh position={[0, 3.04, 0]} rotation={[0, Math.PI / 4, 0]} scale={[0.87, 0.28, 0.87]} castShadow>
        <coneGeometry args={[2.2, 1.35, 4]} />
        <meshStandardMaterial color="#eef4f9" roughness={1} flatShading />
      </mesh>
      {/* Door, step, and a window with a lamp behind it. */}
      <mesh position={[0, 0.72, -1.29]} castShadow>
        <boxGeometry args={[0.68, 1.4, 0.08]} />
        <meshStandardMaterial color="#a45a50" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.09, -1.62]} castShadow receiveShadow>
        <boxGeometry args={[1.1, 0.18, 0.5]} />
        <meshStandardMaterial color="#8b765f" roughness={0.94} />
      </mesh>
      <group position={[1.02, 1.34, -1.28]}>
        <mesh castShadow><boxGeometry args={[0.66, 0.66, 0.1]} /><meshStandardMaterial color="#76543e" roughness={0.86} /></mesh>
        <mesh position={[0, 0, -0.06]}>
          <boxGeometry args={[0.5, 0.5, 0.05]} />
          <meshStandardMaterial color="#ffd98f" emissive="#f6a63a" emissiveIntensity={2.1} roughness={0.32} />
        </mesh>
        <Glow position={[0, 0, -0.16]} color="#ffc46a" scale={1.1} opacity={0.4} />
        <PooledLight position={[0, 0, -0.4]} color="#ffbd62" intensity={1.6} distance={4.4} />
      </group>
      {/* Firewood stacked under the eave. */}
      <group position={[-1.72, 0, -0.4]} rotation={[0, Math.PI / 2, 0]}>
        {[[0.12, 3], [0.34, 2]].map(([y, count]) =>
          Array.from({ length: count }, (_, index) => (
            <mesh key={`${y}-${index}`} position={[(index - (count - 1) / 2) * 0.23, y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.105, 0.105, 0.86, 8]} />
              <meshStandardMaterial color={index % 2 ? "#8a6a4c" : "#775a41"} roughness={0.98} />
            </mesh>
          )),
        )}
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
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[6, 0.5, 3.6]} position={[0, -0.48, 17.6]} friction={0.8} />
        <CuboidCollider args={[1.55, 1.2, 1.25]} position={[-3.7, 1.2, 18.6]} />
        {pines.map(([x, z]) => (
          <CuboidCollider key={`${x}-${z}`} args={[0.28, 1.15, 0.28]} position={[x, 1.15, z]} />
        ))}
      </RigidBody>

      <SnowPlatform
        centre={[0, 17.6]}
        size={[12, 7.2]}
        revealedAt={at}
        gaps={[[0, 14, 3.4], [0, 21.2, 3]]}
      />

      {/* Swept ground around the meeting spot, where the pines were cleared. */}
      <RisingPiece position={[0, 0.03, 17.9]} delay={0.14} revealedAt={at}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[2.6, 28]} />
          <meshStandardMaterial color="#ded9cd" roughness={1} />
        </mesh>
      </RisingPiece>

      <RisingPiece position={[3.0, 0.04, 17.8]} delay={0.3} revealedAt={at} puff={2.2}>
        <group>
          <IceSheet radius={1.5} squash={1.3} />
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
