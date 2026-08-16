import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { useGameStore } from "../../game/state/gameStore";
import type { WorldMaterial } from "../../game/types";
import { getMaterial } from "../../snowpeople/materials/materialDefinitions";
import { MaterialShape } from "./MaterialShape";

function MaterialPickup({ item }: { item: WorldMaterial }) {
  const group = useRef<Group>(null);
  const definition = getMaterial(item.definitionId);
  const phase = item.rotation * 2.4;

  useFrame(({ clock }) => {
    if (!group.current) return;
    group.current.position.y = item.position[1] + 0.46 + Math.sin(clock.elapsedTime * 2.2 + phase) * 0.09;
    group.current.rotation.y += 0.009;
    const pulse = 0.96 + Math.sin(clock.elapsedTime * 3.1 + phase) * 0.04;
    group.current.scale.setScalar(pulse);
  });

  return (
    <group ref={group} position={[item.position[0], item.position[1] + 0.46, item.position[2]]} rotation={[0, item.rotation, 0]}>
      <mesh position={[0, -0.43, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.3, 0.48, 32]} />
        <meshBasicMaterial color="#dff7ff" transparent opacity={0.72} depthWrite={false} />
      </mesh>
      <mesh position={[0, -0.41, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.51, 0.535, 32]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.45} depthWrite={false} />
      </mesh>
      <group scale={0.82}>
        <MaterialShape model={definition.model} color={definition.color} accent={definition.accent} />
      </group>
      {[
        [-0.33, 0.35, 0.08, 0.055],
        [0.29, 0.18, -0.12, 0.04],
        [0.12, 0.5, 0.04, 0.032],
      ].map(([x, y, z, size], index) => (
        <mesh key={index} position={[x, y, z]} rotation={[0, index * 0.8, Math.PI / 4]} scale={[0.48, 1.45, 0.48]}>
          <octahedronGeometry args={[size, 0]} />
          <meshBasicMaterial color={index % 2 ? definition.accent : "#ffffff"} transparent opacity={0.86} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

export function WorldMaterials() {
  const materials = useGameStore((state) => state.worldMaterials);
  const revealedSegments = useGameStore((state) => state.revealedSegments);
  return materials.map((item) => {
    const definition = getMaterial(item.definitionId);
    if (
      definition.requiresSegment &&
      !revealedSegments.some((segment) => segment.id === definition.requiresSegment)
    ) return null;
    return <MaterialPickup key={item.instanceId} item={item} />;
  });
}
