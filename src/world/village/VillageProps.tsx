import { CuboidCollider, RigidBody } from "@react-three/rapier";
import type { Vec3 } from "../../game/types";

/**
 * Small hand-placed props. Both reference frames get much of their village
 * character from rustic timber at ground level — fences, barrels and firewood
 * around the cottages — which also breaks up the large empty snow fields
 * between buildings.
 */

/** Post-and-rail fence with snow settled on every post. */
export function Fence({
  position,
  rotation = 0,
  length = 3.2,
  posts = 4,
}: {
  position: Vec3;
  rotation?: number;
  length?: number;
  posts?: number;
}) {
  const spacing = length / (posts - 1);

  return (
    <RigidBody type="fixed" colliders={false} position={[...position]} rotation={[0, rotation, 0]}>
      <CuboidCollider args={[length / 2, 0.5, 0.1]} position={[0, 0.5, 0]} />
      {Array.from({ length: posts }, (_, index) => {
        const x = -length / 2 + index * spacing;
        const lean = ((index * 37) % 7) * 0.008 - 0.024;
        return (
          <group key={index} position={[x, 0, 0]} rotation={[0, 0, lean]}>
            <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.12, 0.88, 0.12]} />
              <meshStandardMaterial color={index % 2 ? "#7d5b40" : "#8a6547"} roughness={0.96} />
            </mesh>
            <mesh position={[0, 0.9, 0]} scale={[1.5, 0.7, 1.5]} castShadow>
              <sphereGeometry args={[0.075, 9, 6]} />
              <meshStandardMaterial color="#eef4f9" roughness={1} />
            </mesh>
          </group>
        );
      })}
      {[0.32, 0.66].map((y) => (
        <group key={y}>
          <mesh position={[0, y, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
            <cylinderGeometry args={[0.045, 0.045, length, 6]} />
            <meshStandardMaterial color="#8f6a4b" roughness={0.98} />
          </mesh>
          {/* Thin ridge of snow lying along the top of each rail. */}
          <mesh position={[0, y + 0.05, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.55, 1, 1.1]}>
            <cylinderGeometry args={[0.045, 0.045, length * 0.98, 6]} />
            <meshStandardMaterial color="#eaf1f7" roughness={1} />
          </mesh>
        </group>
      ))}
    </RigidBody>
  );
}

/** Snow-topped barrel. */
export function Barrel({ position, rotation = 0, scale = 1 }: { position: Vec3; rotation?: number; scale?: number }) {
  return (
    <group position={[...position]} rotation={[0, rotation, 0]} scale={scale}>
      <mesh position={[0, 0.33, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.26, 0.23, 0.66, 12]} />
        <meshStandardMaterial color="#8b6244" roughness={0.94} />
      </mesh>
      {[0.14, 0.52].map((y) => (
        <mesh key={y} position={[0, y, 0]} castShadow>
          <cylinderGeometry args={[0.272, 0.262, 0.06, 12]} />
          <meshStandardMaterial color="#5d4a3c" metalness={0.25} roughness={0.66} />
        </mesh>
      ))}
      <mesh position={[0, 0.68, 0]} scale={[1, 0.42, 1]} castShadow>
        <sphereGeometry args={[0.27, 14, 8]} />
        <meshStandardMaterial color="#eef4f9" roughness={1} />
      </mesh>
    </group>
  );
}

/** Stacked firewood with a snow cap over the top row. */
export function LogPile({ position, rotation = 0 }: { position: Vec3; rotation?: number }) {
  const rows = [
    { y: 0.13, count: 4 },
    { y: 0.35, count: 3 },
    { y: 0.56, count: 2 },
  ];

  return (
    <group position={[...position]} rotation={[0, rotation, 0]}>
      {rows.map((row) =>
        Array.from({ length: row.count }, (_, index) => {
          const x = (index - (row.count - 1) / 2) * 0.23;
          return (
            <mesh key={`${row.y}-${index}`} position={[x, row.y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.105, 0.105, 0.92, 9]} />
              <meshStandardMaterial color={index % 2 ? "#8a6a4c" : "#775a41"} roughness={0.98} />
            </mesh>
          );
        }),
      )}
      <mesh position={[0, 0.68, 0]} scale={[0.28, 0.09, 0.5]} castShadow>
        <sphereGeometry args={[1, 12, 8]} />
        <meshStandardMaterial color="#ecf2f8" roughness={1} />
      </mesh>
    </group>
  );
}
