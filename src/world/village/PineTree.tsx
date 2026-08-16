import { CuboidCollider, RigidBody } from "@react-three/rapier";
import type { Vec3 } from "../../game/types";

const LAYERS = [
  { y: 1.35, radius: 1.08, height: 1.48 },
  { y: 1.93, radius: 0.93, height: 1.46 },
  { y: 2.48, radius: 0.73, height: 1.36 },
  { y: 2.96, radius: 0.52, height: 1.2 },
] as const;

export function PineTree({ position, scale = 1 }: { position: Vec3; scale?: number }) {
  const phase = Math.abs(position[0] * 1.73 + position[2] * 2.19) % 1;

  return (
    <RigidBody type="fixed" colliders={false} position={[...position]}>
      <CuboidCollider args={[0.38 * scale, 1.3 * scale, 0.38 * scale]} position={[0, 1.3 * scale, 0]} />
      <group scale={scale} rotation={[phase * 0.018, phase * Math.PI * 0.45, (phase - 0.5) * 0.035]}>
        <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.2, 0.31, 1.56, 8]} />
          <meshStandardMaterial color="#684835" roughness={1} />
        </mesh>
        <mesh position={[0, 0.28, 0]} scale={[1.22, 0.34, 1.05]} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.42, 0]} />
          <meshStandardMaterial color="#e6edf4" roughness={1} />
        </mesh>

        {LAYERS.map((layer, index) => {
          const twist = phase * 2.4 + index * 0.77;
          return (
            <group key={layer.y} rotation={[0, twist, 0]}>
              <mesh position={[0, layer.y, 0]} rotation={[0.02 * (index % 2 ? -1 : 1), 0, 0]} castShadow receiveShadow>
                <coneGeometry args={[layer.radius, layer.height, 9]} />
                <meshStandardMaterial color={index % 2 ? "#2b6353" : "#1f4f43"} roughness={0.96} />
              </mesh>
              {[-1, 1].map((clump, clumpIndex) => {
                const angle = twist + clump * 1.85;
                const distance = layer.radius * (0.4 + clumpIndex * 0.1);
                return (
                  <mesh
                    key={clump}
                    position={[Math.cos(angle) * distance, layer.y + layer.height * (0.13 + clumpIndex * 0.035), Math.sin(angle) * distance]}
                    scale={[layer.radius * 0.5, 0.105 + index * 0.012, layer.radius * 0.34]}
                    rotation={[0, -angle + clump * 0.2, clump * 0.06]}
                    castShadow
                    receiveShadow
                  >
                    <sphereGeometry args={[1, 12, 7]} />
                    <meshStandardMaterial color={clumpIndex === 1 ? "#f0f5fa" : "#e4ecf4"} roughness={0.98} />
                  </mesh>
                );
              })}
              <mesh position={[0, layer.y - layer.height * 0.22, 0]} rotation={[0, twist * -0.6, 0]} castShadow>
                <coneGeometry args={[layer.radius * 0.72, layer.height * 0.68, 8]} />
                <meshStandardMaterial color="#39795f" roughness={0.97} />
              </mesh>
            </group>
          );
        })}

        <mesh position={[0, 3.68, 0]} scale={[0.38, 0.22, 0.38]} castShadow>
          <dodecahedronGeometry args={[0.65, 1]} />
          <meshStandardMaterial color="#ebf1f7" roughness={1} />
        </mesh>
      </group>
    </RigidBody>
  );
}
