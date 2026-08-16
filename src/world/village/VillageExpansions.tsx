import { useRef, type ComponentType, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import type { Group } from "three";
import type { VillageSegmentId, VillageSegmentState } from "../../game/types";
import { useGameStore } from "../../game/state/gameStore";
import { VILLAGE_PALETTE } from "../../game/constants";

function RisingPiece({
  children,
  delay,
  position,
  revealedAt,
}: {
  children: ReactNode;
  delay: number;
  position: [number, number, number];
  revealedAt: number;
}) {
  const group = useRef<Group>(null);

  useFrame(() => {
    if (!group.current) return;
    const elapsed = Math.max(0, (Date.now() - revealedAt) / 1000 - delay);
    const progress = Math.min(1, elapsed / 0.85);
    const eased = 1 - (1 - progress) ** 3;
    group.current.position.y = position[1] - (1 - eased) * 1.8;
    group.current.scale.set(0.72 + eased * 0.28, Math.max(0.05, eased), 0.72 + eased * 0.28);
  });

  return <group ref={group} position={position} scale={0.05}>{children}</group>;
}

function LittlePine({ scale = 1 }: { scale?: number }) {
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
            <meshStandardMaterial color={index % 2 ? "#39715c" : "#2f6654"} roughness={0.95} />
          </mesh>
          <mesh position={[0, y + 0.18, 0]} scale={[1, 0.2, 1]} castShadow>
            <coneGeometry args={[0.64 - index * 0.12, 1, 8]} />
            <meshStandardMaterial color="#f8fcff" roughness={1} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function LanternPost({ color = "#f4bd4f" }: { color?: string }) {
  return (
    <group>
      <mesh position={[0, 0.75, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.05, 1.5, 7]} />
        <meshStandardMaterial color="#69482f" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.48, 0]} castShadow>
        <boxGeometry args={[0.3, 0.38, 0.3]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} roughness={0.45} />
      </mesh>
      <mesh position={[0, 1.72, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.27, 0.25, 4]} />
        <meshStandardMaterial color="#31576a" roughness={0.75} />
      </mesh>
    </group>
  );
}

function WoodlandGlade({ segment }: { segment: VillageSegmentState }) {
  return (
    <group>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[6, 0.5, 3.5]} position={[0, -0.48, 17.5]} friction={0.8} />
        <CuboidCollider args={[1.55, 1.2, 1.25]} position={[-3.7, 1.2, 18.6]} />
        {[[-4.8, 16], [4.7, 16.1], [-4.5, 20], [4.6, 19.8]].map(([x, z]) => (
          <CuboidCollider key={`${x}-${z}`} args={[0.28, 1.15, 0.28]} position={[x, 1.15, z]} />
        ))}
      </RigidBody>
      <RisingPiece position={[0, -0.14, 17.5]} delay={0} revealedAt={segment.revealedAt}>
        <mesh receiveShadow>
          <boxGeometry args={[12, 0.3, 7]} />
          <meshStandardMaterial color="#eef9fc" roughness={1} />
        </mesh>
      </RisingPiece>
      <RisingPiece position={[0, 0.03, 16.8]} delay={0.16} revealedAt={segment.revealedAt}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[2.1, 6.6]} />
          <meshStandardMaterial color={VILLAGE_PALETTE.path} roughness={1} />
        </mesh>
      </RisingPiece>
      <RisingPiece position={[2.1, 0.04, 18.5]} delay={0.3} revealedAt={segment.revealedAt}>
        <mesh scale={[1.45, 0.18, 1]} castShadow receiveShadow>
          <cylinderGeometry args={[1.3, 1.3, 0.24, 24]} />
          <meshStandardMaterial color="#79c8de" metalness={0.05} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.1, 0]} scale={[1.25, 0.08, 0.82]}>
          <cylinderGeometry args={[1.2, 1.2, 0.12, 24]} />
          <meshStandardMaterial color="#dff7fb" transparent opacity={0.72} roughness={0.2} />
        </mesh>
      </RisingPiece>
      <RisingPiece position={[-3.7, 0, 18.6]} delay={0.45} revealedAt={segment.revealedAt}>
        <mesh position={[0, 1.05, 0]} castShadow>
          <boxGeometry args={[3.1, 2.1, 2.5]} />
          <meshStandardMaterial color="#e7c88e" roughness={0.92} />
        </mesh>
        <mesh position={[0, 2.5, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[2.25, 1.45, 4]} />
          <meshStandardMaterial color="#39715c" roughness={0.88} />
        </mesh>
        <mesh position={[0, 3.02, 0]} rotation={[0, Math.PI / 4, 0]} scale={[0.85, 0.25, 0.85]} castShadow>
          <coneGeometry args={[2.2, 1.35, 4]} />
          <meshStandardMaterial color="#ffffff" roughness={1} />
        </mesh>
        <mesh position={[0, 0.72, -1.27]} castShadow>
          <boxGeometry args={[0.68, 1.4, 0.08]} />
          <meshStandardMaterial color="#a45a50" roughness={0.8} />
        </mesh>
      </RisingPiece>
      {[[-4.8, 16, 0.92], [4.7, 16.1, 0.82], [-4.5, 20, 1], [4.6, 19.8, 0.9]].map(
        ([x, z, scale], index) => (
          <RisingPiece key={`${x}-${z}`} position={[x, 0, z]} delay={0.58 + index * 0.12} revealedAt={segment.revealedAt}>
            <LittlePine scale={scale} />
          </RisingPiece>
        ),
      )}
      {[-1.5, 1.5].map((x, index) => (
        <RisingPiece key={x} position={[x, 0, 15]} delay={0.8 + index * 0.13} revealedAt={segment.revealedAt}>
          <LanternPost color="#f7d06c" />
        </RisingPiece>
      ))}
    </group>
  );
}

function MarketStall({ color, accent }: { color: string; accent: string }) {
  return (
    <group>
      <mesh position={[0, 0.95, 0]} castShadow>
        <boxGeometry args={[2.3, 0.14, 1.35]} />
        <meshStandardMaterial color="#916744" roughness={0.9} />
      </mesh>
      {[-0.95, 0.95].map((x) => (
        <mesh key={x} position={[x, 1.75, 0]} castShadow>
          <boxGeometry args={[0.08, 2.7, 0.08]} />
          <meshStandardMaterial color="#765037" roughness={1} />
        </mesh>
      ))}
      <mesh position={[0, 2.85, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.25, 1.45, 2.65, 4]} />
        <meshStandardMaterial color={color} roughness={0.82} />
      </mesh>
      {[-0.66, 0, 0.66].map((x) => (
        <mesh key={x} position={[x, 2.73, -0.72]} castShadow>
          <boxGeometry args={[0.33, 0.38, 0.06]} />
          <meshStandardMaterial color={accent} roughness={0.88} />
        </mesh>
      ))}
      {[-0.55, 0, 0.55].map((x, index) => (
        <mesh key={x} position={[x, 1.12, -0.18]} castShadow>
          <sphereGeometry args={[0.18 + index * 0.025, 10, 7]} />
          <meshStandardMaterial color={index % 2 ? accent : color} roughness={0.75} />
        </mesh>
      ))}
    </group>
  );
}

function FrostfairMarket({ segment }: { segment: VillageSegmentState }) {
  return (
    <group>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[3.5, 0.5, 6]} position={[17.5, -0.48, 5]} friction={0.8} />
        {[[16.3, 1.2], [18.8, 5], [16.2, 8.7]].map(([x, z]) => (
          <CuboidCollider key={`${x}-${z}`} args={[1.2, 1.4, 0.8]} position={[x, 1.4, z]} />
        ))}
      </RigidBody>
      <RisingPiece position={[17.5, -0.14, 5]} delay={0} revealedAt={segment.revealedAt}>
        <mesh receiveShadow>
          <boxGeometry args={[7, 0.3, 12]} />
          <meshStandardMaterial color="#f4fbfd" roughness={1} />
        </mesh>
      </RisingPiece>
      <RisingPiece position={[16.6, 0.03, 5]} delay={0.15} revealedAt={segment.revealedAt}>
        <mesh rotation={[-Math.PI / 2, 0, Math.PI / 2]} receiveShadow>
          <planeGeometry args={[2.2, 6.8]} />
          <meshStandardMaterial color={VILLAGE_PALETTE.path} roughness={1} />
        </mesh>
      </RisingPiece>
      {([
        [16.3, 0, 1.2, "#d94b5f", "#fff0c9"],
        [18.8, 0, 5, "#4e91c8", "#f5c250"],
        [16.2, 0, 8.7, "#835a91", "#ef9a7c"],
      ] as const).map(([x, y, z, color, accent], index) => (
        <RisingPiece key={String(z)} position={[x, y, z]} delay={0.34 + index * 0.18} revealedAt={segment.revealedAt}>
          <MarketStall color={color} accent={accent} />
        </RisingPiece>
      ))}
      {[1.6, 4.2, 6.8, 9.4].map((z, index) => (
        <RisingPiece key={z} position={[20, 0, z]} delay={0.75 + index * 0.1} revealedAt={segment.revealedAt}>
          <LanternPost color={index % 2 ? "#ef7d72" : "#f6c854"} />
        </RisingPiece>
      ))}
    </group>
  );
}

const SEGMENT_COMPONENTS: Record<VillageSegmentId, ComponentType<{ segment: VillageSegmentState }>> = {
  "woodland-glade": WoodlandGlade,
  "frostfair-market": FrostfairMarket,
};

export function VillageExpansions() {
  const segments = useGameStore((state) => state.revealedSegments);
  return segments.map((segment) => {
    const Segment = SEGMENT_COMPONENTS[segment.id];
    return <Segment key={segment.id} segment={segment} />;
  });
}
