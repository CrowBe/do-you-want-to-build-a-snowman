import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BackSide, Object3D, type Group, type InstancedMesh } from "three";

const flakeDummy = new Object3D();

function DistantLandscape() {
  const mountains = useMemo(
    () => Array.from({ length: 15 }, (_, index) => {
      const angle = (index / 15) * Math.PI * 2;
      const distance = 31 + (index % 3) * 2.4;
      return {
        position: [Math.sin(angle) * distance, -1.5, Math.cos(angle) * distance] as [number, number, number],
        height: 8 + (index % 5) * 1.3,
        radius: 4.2 + (index % 4) * 0.8,
        rotation: angle * 0.37,
      };
    }),
    [],
  );

  return (
    <group>
      <mesh scale={[-1, 1, 1]}>
        <sphereGeometry args={[72, 24, 16]} />
        <meshBasicMaterial color="#a9dbee" side={BackSide} fog={false} />
      </mesh>
      {mountains.map((mountain, index) => (
        <group key={index} position={mountain.position} rotation={[0, mountain.rotation, 0]}>
          <mesh position={[0, mountain.height * 0.46, 0]} scale={[1, 0.82, 0.72]}>
            <coneGeometry args={[mountain.radius, mountain.height, 5]} />
            <meshStandardMaterial color={index % 2 ? "#82a9bb" : "#769cad"} roughness={1} />
          </mesh>
          <mesh position={[0, mountain.height * 0.79, 0]} scale={[1.02, 0.38, 0.74]}>
            <coneGeometry args={[mountain.radius * 0.7, mountain.height * 0.58, 5]} />
            <meshStandardMaterial color="#dcecf2" roughness={1} />
          </mesh>
        </group>
      ))}
      {[
        [-18, 13, 22, 2.6],
        [17, 15, 26, 3.2],
        [2, 17, 34, 2.2],
      ].map(([x, y, z, scale], index) => (
        <group key={index} position={[x, y, z]} scale={scale}>
          {[-0.8, 0, 0.85].map((offset, puff) => (
            <mesh key={puff} position={[offset, Math.abs(offset) * -0.12, 0]} scale={[1.25, 0.52, 0.66]}>
              <sphereGeometry args={[0.75, 10, 7]} />
              <meshBasicMaterial color="#eaf5f8" transparent opacity={0.52} depthWrite={false} fog={false} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

export function Atmosphere() {
  const group = useRef<Group>(null);
  const snow = useRef<InstancedMesh>(null);
  const flakes = useMemo(
    () => Array.from({ length: 110 }, (_, index) => ({
      x: ((index * 47) % 34) - 17,
      y: 1.2 + ((index * 31) % 110) / 10,
      z: ((index * 67) % 34) - 17,
      size: 0.018 + (index % 5) * 0.009,
      speed: 0.1 + (index % 7) * 0.025,
      drift: 0.16 + (index % 4) * 0.07,
    })),
    [],
  );

  useLayoutEffect(() => {
    if (!snow.current) return;
    flakes.forEach((flake, index) => {
      flakeDummy.position.set(flake.x, flake.y, flake.z);
      flakeDummy.scale.setScalar(flake.size);
      flakeDummy.updateMatrix();
      snow.current?.setMatrixAt(index, flakeDummy.matrix);
    });
    snow.current.instanceMatrix.needsUpdate = true;
  }, [flakes]);

  useFrame(({ clock }) => {
    if (!group.current || !snow.current) return;
    flakes.forEach((flake, index) => {
      flakeDummy.position.set(
        flake.x + Math.sin(clock.elapsedTime * flake.drift + index) * 0.32,
        0.8 + ((flake.y - clock.elapsedTime * flake.speed + 28) % 11),
        flake.z + Math.cos(clock.elapsedTime * 0.17 + index * 0.7) * 0.12,
      );
      flakeDummy.rotation.set(clock.elapsedTime * 0.2 + index, index * 0.5, 0);
      flakeDummy.scale.setScalar(flake.size);
      flakeDummy.updateMatrix();
      snow.current?.setMatrixAt(index, flakeDummy.matrix);
    });
    snow.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={group}>
      <DistantLandscape />
      <instancedMesh ref={snow} args={[undefined, undefined, flakes.length]} frustumCulled={false}>
        <icosahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.86} depthWrite={false} />
      </instancedMesh>
    </group>
  );
}
