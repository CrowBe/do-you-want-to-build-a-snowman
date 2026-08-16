import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { WORLD_HALF_SIZE } from "../../game/constants";
import { useGameStore } from "../../game/state/gameStore";
import { BuildArea } from "./BuildArea";
import { House } from "./House";
import { PineTree } from "./PineTree";
import { VillageExpansions } from "./VillageExpansions";
import { VillageGround } from "./VillageGround";
import { Barrel, Fence, LogPile } from "./VillageProps";

const TREES = [
  [-11.4, 0, -5.5, 0.95], [-10.6, 0, -1.8, 1.08], [-11.8, 0, 2.1, 0.83],
  [-10.7, 0, 6.3, 1.14], [11.2, 0, -5.9, 0.92], [10.7, 0, -1.3, 1.08],
  [11.6, 0, 3.1, 0.86], [10.5, 0, 6.4, 1.13], [-5.3, 0, 10.8, 1.02],
  [-2.4, 0, 12.3, 0.9], [2.5, 0, 11.4, 1.12], [5.6, 0, 12.1, 0.88],
] as const;

function Garden() {
  return (
    <group position={[6.7, 0, -1.9]}>
      <mesh position={[0, 0.08, 0]} receiveShadow><boxGeometry args={[4.3, 0.14, 3.2]} /><meshStandardMaterial color="#d4ebf3" roughness={1} /></mesh>
      {[-1.25, -0.42, 0.42, 1.25].map((x) => (
        <group key={x} position={[x, 0.16, 0]}>
          <mesh receiveShadow><boxGeometry args={[0.45, 0.12, 2.45]} /><meshStandardMaterial color="#9c7652" roughness={1} /></mesh>
          {[-0.8, 0, 0.8].map((z) => (
            <mesh key={z} position={[0, 0.18, z]} castShadow><coneGeometry args={[0.12, 0.35, 6]} /><meshStandardMaterial color="#4f8a5f" roughness={1} /></mesh>
          ))}
        </group>
      ))}
      {[-2.12, 2.12].map((x) => (
        <group key={x} position={[x, 0.38, 0]}>
          <mesh castShadow><boxGeometry args={[0.1, 0.76, 3.15]} /><meshStandardMaterial color="#72513b" roughness={0.98} /></mesh>
          {[-1.35, 0, 1.35].map((z) => (
            <mesh key={z} position={[0, 0.1, z]} scale={[1.5, 0.5, 1.5]} castShadow>
              <sphereGeometry args={[0.09, 9, 6]} />
              <meshStandardMaterial color="#e9f0f6" roughness={1} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function VillageLantern({ position, rotation = 0 }: { position: [number, number, number]; rotation?: number }) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, 1.15, 0]} castShadow><cylinderGeometry args={[0.07, 0.1, 2.3, 8]} /><meshStandardMaterial color="#624936" roughness={0.94} /></mesh>
      <mesh position={[0.28, 2.18, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.055, 0.07, 0.6, 8]} /><meshStandardMaterial color="#624936" roughness={0.94} /></mesh>
      <mesh position={[0.55, 1.91, 0]} castShadow><boxGeometry args={[0.34, 0.42, 0.3]} /><meshStandardMaterial color="#4b433a" roughness={0.72} /></mesh>
      <mesh position={[0.55, 1.91, 0.161]}><boxGeometry args={[0.22, 0.29, 0.025]} /><meshStandardMaterial color="#ffd786" emissive="#ffae3d" emissiveIntensity={2.4} roughness={0.25} /></mesh>
      <mesh position={[0.55, 1.91, -0.161]}><boxGeometry args={[0.22, 0.29, 0.025]} /><meshStandardMaterial color="#ffd786" emissive="#ffae3d" emissiveIntensity={2.4} roughness={0.25} /></mesh>
      <mesh position={[0.731, 1.91, 0]} rotation={[0, Math.PI / 2, 0]}><boxGeometry args={[0.22, 0.29, 0.025]} /><meshStandardMaterial color="#ffd786" emissive="#ffae3d" emissiveIntensity={2.4} roughness={0.25} /></mesh>
      <mesh position={[0.369, 1.91, 0]} rotation={[0, Math.PI / 2, 0]}><boxGeometry args={[0.22, 0.29, 0.025]} /><meshStandardMaterial color="#ffd786" emissive="#ffae3d" emissiveIntensity={2.4} roughness={0.25} /></mesh>
      <mesh position={[0, 2.34, 0]} scale={[1.25, 0.26, 1.25]} castShadow><sphereGeometry args={[0.16, 9, 6]} /><meshStandardMaterial color="#ecf2f8" roughness={1} /></mesh>
    </group>
  );
}

function VillageDetails() {
  return (
    <>
      <Garden />
      <group position={[2.7, 0, 2.2]}>
        <mesh position={[0, 0.46, 0]} castShadow receiveShadow><cylinderGeometry args={[0.95, 1.12, 0.72, 14]} /><meshStandardMaterial color="#8298a1" roughness={0.96} /></mesh>
        <mesh position={[0, 0.82, 0]} castShadow receiveShadow><torusGeometry args={[0.72, 0.17, 8, 18]} /><meshStandardMaterial color="#a6b4b8" roughness={0.94} /></mesh>
        <mesh position={[0, 0.82, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.59, 24]} /><meshStandardMaterial color="#7fd0e1" emissive="#4aaac2" emissiveIntensity={0.24} metalness={0.04} roughness={0.22} /></mesh>
        <mesh position={[0, 0.95, 0]} scale={[0.98, 0.13, 0.98]} castShadow><sphereGeometry args={[0.78, 16, 9]} /><meshStandardMaterial color="#edf3f9" roughness={1} /></mesh>
      </group>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 3.7, 0, -5.7]}>
          <mesh position={[0, 0.45, 0]} castShadow><boxGeometry args={[1.55, 0.12, 0.48]} /><meshStandardMaterial color="#8b6647" /></mesh>
          <mesh position={[-0.57, 0.22, 0]} castShadow><boxGeometry args={[0.12, 0.48, 0.42]} /><meshStandardMaterial color="#765037" /></mesh>
          <mesh position={[0.57, 0.22, 0]} castShadow><boxGeometry args={[0.12, 0.48, 0.42]} /><meshStandardMaterial color="#765037" /></mesh>
          <mesh position={[0, 0.55, 0]} scale={[0.98, 0.11, 0.3]} castShadow><sphereGeometry args={[0.8, 14, 8]} /><meshStandardMaterial color="#edf3f9" roughness={1} /></mesh>
        </group>
      ))}
      <VillageLantern position={[-2.8, 0, -0.6]} rotation={0.4} />
      <VillageLantern position={[3.8, 0, -0.5]} rotation={2.75} />
      <VillageLantern position={[-2.1, 0, 4.1]} rotation={-0.3} />

      {/* Timber dressing beside each cottage. Runs are kept clear of the paths
          and the build circle so they never block a route. */}
      <Fence position={[-4.5, 0, -5.4]} rotation={Math.PI / 2} length={3.4} posts={5} />
      <Fence position={[4.7, 0, -5.6]} rotation={Math.PI / 2} length={3.4} posts={5} />
      <Fence position={[-9.9, 0, 1.1]} length={3.2} posts={4} />
      <Fence position={[9.9, 0, 1.2]} length={3.2} posts={4} />
      <Fence position={[-7.3, 0, 8.5]} length={3.6} posts={5} />
      <Fence position={[7.4, 0, 8.6]} length={3.6} posts={5} />

      <Barrel position={[-5.35, 0, -3.9]} rotation={0.4} />
      <Barrel position={[-4.85, 0, -4.25]} rotation={-0.8} scale={0.82} />
      <Barrel position={[9.15, 0, -4.4]} rotation={1.1} />
      <LogPile position={[-9.2, 0, -4.1]} rotation={0.18} />
      <LogPile position={[9.3, 0, 3.4]} rotation={-1.42} />
    </>
  );
}

function VillageBounds() {
  const woodlandRevealed = useGameStore((state) => state.revealedSegments.some((segment) => segment.id === "woodland-glade"));
  const marketRevealed = useGameStore((state) => state.revealedSegments.some((segment) => segment.id === "frostfair-market"));

  return (
    <RigidBody type="fixed" colliders={false}>
      <CuboidCollider args={[WORLD_HALF_SIZE, 0.5, WORLD_HALF_SIZE]} position={[0, -0.48, 0]} friction={0.8} />
      <CuboidCollider args={[WORLD_HALF_SIZE, 1.5, 0.3]} position={[0, 1.2, -WORLD_HALF_SIZE]} />
      <CuboidCollider args={[0.3, 1.5, WORLD_HALF_SIZE]} position={[-WORLD_HALF_SIZE, 1.2, 0]} />

      {woodlandRevealed ? (
        <>
          <CuboidCollider args={[4, 1.5, 0.3]} position={[-10, 1.2, WORLD_HALF_SIZE]} />
          <CuboidCollider args={[4, 1.5, 0.3]} position={[10, 1.2, WORLD_HALF_SIZE]} />
          <CuboidCollider args={[6, 1.5, 0.3]} position={[0, 1.2, 21]} />
          <CuboidCollider args={[0.3, 1.5, 3.5]} position={[-6, 1.2, 17.5]} />
          <CuboidCollider args={[0.3, 1.5, 3.5]} position={[6, 1.2, 17.5]} />
        </>
      ) : <CuboidCollider args={[WORLD_HALF_SIZE, 1.5, 0.3]} position={[0, 1.2, WORLD_HALF_SIZE]} />}

      {marketRevealed ? (
        <>
          <CuboidCollider args={[0.3, 1.5, 7.5]} position={[WORLD_HALF_SIZE, 1.2, -6.5]} />
          <CuboidCollider args={[0.3, 1.5, 1.5]} position={[WORLD_HALF_SIZE, 1.2, 12.5]} />
          <CuboidCollider args={[0.3, 1.5, 6]} position={[21, 1.2, 5]} />
          <CuboidCollider args={[3.5, 1.5, 0.3]} position={[17.5, 1.2, -1]} />
          <CuboidCollider args={[3.5, 1.5, 0.3]} position={[17.5, 1.2, 11]} />
        </>
      ) : <CuboidCollider args={[0.3, 1.5, WORLD_HALF_SIZE]} position={[WORLD_HALF_SIZE, 1.2, 0]} />}
    </RigidBody>
  );
}

export function Village() {
  return (
    <group>
      <VillageBounds />
      <VillageGround />
      <House position={[-7.2, 0, -5.5]} wallColor="#e9c987" roofColor="#ca4459" doorColor="#39745e" variant={0} />
      <House position={[7.4, 0, -5.7]} wallColor="#b9d9e4" roofColor="#3f80b3" doorColor="#ca5c55" variant={1} />
      <House position={[-7.5, 0, 4.7]} rotation={Math.PI} wallColor="#e8b8ac" roofColor="#775082" doorColor="#39745e" variant={2} />
      <House position={[7.5, 0, 4.8]} rotation={Math.PI} wallColor="#c9d59a" roofColor="#ca6747" doorColor="#4b7191" variant={3} />
      {TREES.map(([x, y, z, scale]) => <PineTree key={`${x}-${z}`} position={[x, y, z]} scale={scale} />)}
      <BuildArea />
      <VillageDetails />
      <VillageExpansions />
    </group>
  );
}
