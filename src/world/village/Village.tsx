import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { WORLD_HALF_SIZE } from "../../game/constants";
import { useGameStore } from "../../game/state/gameStore";
import { BuildArea } from "./BuildArea";
import { House } from "./House";
import { PineTree } from "./PineTree";
import { SegmentTrails, useOpeningSegments } from "./SegmentTrail";
import { VillageExpansions } from "./VillageExpansions";
import { VillageGround } from "./VillageGround";
import { villageWallColliders } from "./boundaries";
import { HOUSES, LANTERNS, TREES } from "./villageLayout";
import { Barrel, Fence, LogPile } from "./VillageProps";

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
      {LANTERNS.map(([x, z, rotation]) => (
        <VillageLantern key={`${x}-${z}`} position={[x, 0, z]} rotation={rotation} />
      ))}

      {/* Timber dressing beside each cottage. Runs are kept clear of the paths,
          the build circle and the lanes out to each new place, so they never
          block a route. */}
      <Fence position={[-4.5, 0, -5.4]} rotation={Math.PI / 2} length={3.4} posts={5} />
      <Fence position={[4.7, 0, -5.6]} rotation={Math.PI / 2} length={3.4} posts={5} />
      <Fence position={[-5.9, 0, 7.8]} length={3.4} posts={5} />
      <Fence position={[5.9, 0, 7.8]} length={3.4} posts={5} />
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

/**
 * Every wall in the world, derived from the wall/gate table rather than written
 * out per segment. A doorway opens the moment a friend *sets off* for the place
 * beyond it, so the child can follow them out along the opening path.
 */
function VillageBounds() {
  const revealed = useGameStore((state) => state.revealedSegments);
  const opening = useOpeningSegments();
  const walls = villageWallColliders(revealed.map((segment) => segment.id), opening);

  return (
    <RigidBody type="fixed" colliders={false}>
      <CuboidCollider args={[WORLD_HALF_SIZE, 0.5, WORLD_HALF_SIZE]} position={[0, -0.48, 0]} friction={0.8} />
      {walls.map((wall) => (
        <CuboidCollider key={wall.id} args={wall.args} position={wall.position} />
      ))}
    </RigidBody>
  );
}

export function Village() {
  return (
    <group>
      <VillageBounds />
      <VillageGround />
      {HOUSES.map((house) => <House key={`${house.position[0]}-${house.position[2]}`} {...house} />)}
      {TREES.map(([x, y, z, scale]) => <PineTree key={`${x}-${z}`} position={[x, y, z]} scale={scale} />)}
      <BuildArea />
      <VillageDetails />
      <SegmentTrails />
      <VillageExpansions />
    </group>
  );
}
