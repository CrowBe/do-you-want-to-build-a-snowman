import { BUILD_SITE_POSITION } from "../../game/constants";

/**
 * The build circle, modelled on the reference frames: a shallow bank of packed
 * snow ringed by a low stone kerb, rather than the flat tinted disc it was.
 */
const KERB = Array.from({ length: 34 }, (_, index) => {
  const angle = (index / 34) * Math.PI * 2;
  return {
    angle,
    position: [Math.cos(angle) * 2.06, 0.09 + (index % 3) * 0.018, Math.sin(angle) * 2.06] as [number, number, number],
    scale: [0.21 + (index % 4) * 0.022, 0.13 + (index % 3) * 0.016, 0.17 + (index % 2) * 0.02] as [number, number, number],
    color: index % 3 === 0 ? "#a8a396" : index % 3 === 1 ? "#bcb3a0" : "#9ba49f",
  };
});

export function BuildArea() {
  return (
    <group position={[...BUILD_SITE_POSITION]}>
      {/* Shallow mound of trodden snow inside the ring. */}
      <mesh position={[0, -0.36, 0]} scale={[2.05, 0.46, 2.05]} receiveShadow>
        <sphereGeometry args={[1, 40, 20]} />
        <meshStandardMaterial color="#e9f0f6" roughness={0.97} />
      </mesh>

      {KERB.map((stone, index) => (
        <mesh
          key={index}
          position={stone.position}
          rotation={[0.06, -stone.angle + index * 0.21, (index % 2 ? 1 : -1) * 0.07]}
          scale={stone.scale}
          castShadow
          receiveShadow
        >
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={stone.color} roughness={1} />
        </mesh>
      ))}
      {/* Snow settled on top of the kerb. */}
      {KERB.map((stone, index) => (
        <mesh
          key={`snow-${index}`}
          position={[stone.position[0], stone.position[1] + stone.scale[1] * 0.85, stone.position[2]]}
          rotation={[0, -stone.angle, 0]}
          scale={[stone.scale[0] * 0.92, 0.035, stone.scale[2] * 0.98]}
          castShadow
        >
          <sphereGeometry args={[1, 10, 6]} />
          <meshStandardMaterial color="#f0f5fa" roughness={1} />
        </mesh>
      ))}

      {/* Coloured markers, as in the reference build circle. */}
      {[0, 1, 2, 3, 4, 5].map((index) => {
        const angle = (index / 6) * Math.PI * 2 + 0.3;
        return (
          <mesh
            key={index}
            position={[Math.cos(angle) * 1.6, 0.11, Math.sin(angle) * 1.6]}
            rotation={[0, angle, 0]}
            castShadow
          >
            <cylinderGeometry args={[0.14, 0.16, 0.22, 12]} />
            <meshStandardMaterial
              color={index % 3 === 0 ? "#d94b5f" : index % 3 === 1 ? "#f3b84b" : "#5aa9c4"}
              roughness={0.62}
            />
          </mesh>
        );
      })}

      <group position={[-1.95, 0, -1.5]} rotation={[0, 0.3, 0]}>
        <mesh position={[0, 0.62, 0]} castShadow><cylinderGeometry args={[0.055, 0.085, 1.25, 8]} /><meshStandardMaterial color="#765037" roughness={0.96} /></mesh>
        <mesh position={[0.58, 1.13, 0]} castShadow><boxGeometry args={[1.25, 0.55, 0.09]} /><meshStandardMaterial color="#f4ddaf" roughness={0.9} /></mesh>
        <mesh position={[0.58, 1.13, 0.05]}>
          <boxGeometry args={[0.88, 0.065, 0.035]} />
          <meshStandardMaterial color="#4e91c8" />
        </mesh>
        <mesh position={[0.58, 1.43, 0]} scale={[1.32, 0.2, 1.05]} castShadow>
          <sphereGeometry args={[0.5, 12, 8]} />
          <meshStandardMaterial color="#f0f5fa" roughness={1} />
        </mesh>
        <mesh position={[0, 1.28, 0]} scale={[1.2, 0.3, 1.2]} castShadow><sphereGeometry args={[0.09, 8, 6]} /><meshStandardMaterial color="#eef4f9" roughness={1} /></mesh>
      </group>
    </group>
  );
}
