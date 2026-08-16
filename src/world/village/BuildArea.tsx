import { BUILD_SITE_POSITION } from "../../game/constants";

export function BuildArea() {
  return (
    <group position={[...BUILD_SITE_POSITION]}>
      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[2.18, 48]} />
        <meshStandardMaterial color="#dceff6" roughness={0.94} />
      </mesh>
      <mesh position={[0, 0.08, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <torusGeometry args={[1.95, 0.15, 8, 48]} />
        <meshStandardMaterial color="#fafdff" roughness={0.98} />
      </mesh>
      <mesh position={[0, 0.048, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.68, 1.73, 48]} />
        <meshStandardMaterial color="#69a8c3" emissive="#5daac4" emissiveIntensity={0.15} roughness={0.72} />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((index) => {
        const angle = (index / 6) * Math.PI * 2;
        return (
          <mesh key={index} position={[Math.cos(angle) * 1.78, 0.2, Math.sin(angle) * 1.78]} rotation={[0.1, angle, 0.15]} castShadow>
            <dodecahedronGeometry args={[0.13, 1]} />
            <meshStandardMaterial color={index % 2 ? "#f3b84b" : "#d94b5f"} emissive={index % 2 ? "#b87519" : "#9c243a"} emissiveIntensity={0.18} roughness={0.56} />
          </mesh>
        );
      })}
      <group position={[-1.75, 0, -1.3]} rotation={[0, 0.3, 0]}>
        <mesh position={[0, 0.62, 0]} castShadow><cylinderGeometry args={[0.055, 0.085, 1.25, 8]} /><meshStandardMaterial color="#765037" roughness={0.96} /></mesh>
        <mesh position={[0.58, 1.13, 0]} castShadow><boxGeometry args={[1.25, 0.55, 0.09]} /><meshStandardMaterial color="#f4ddaf" roughness={0.9} /></mesh>
        <mesh position={[0.58, 1.13, 0.05]}>
          <boxGeometry args={[0.88, 0.065, 0.035]} />
          <meshStandardMaterial color="#4e91c8" />
        </mesh>
        <mesh position={[0, 1.28, 0]} scale={[1.2, 0.3, 1.2]} castShadow><sphereGeometry args={[0.09, 8, 6]} /><meshStandardMaterial color="#ffffff" roughness={1} /></mesh>
      </group>
    </group>
  );
}
