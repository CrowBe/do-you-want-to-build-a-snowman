import { useLayoutEffect, useMemo, useRef } from "react";
import { Color, Object3D, type InstancedMesh } from "three";
import { VILLAGE_PALETTE, WORLD_HALF_SIZE } from "../../game/constants";

const dummy = new Object3D();
const stoneColors = ["#aaa69a", "#beb5a1", "#9da7a3", "#c8bda5"].map((color) => new Color(color));

type GroundInstance = {
  position: [number, number, number];
  rotation: number;
  scale: [number, number, number];
};

function makePathStones() {
  const stones: GroundInstance[] = [];
  const addStone = (x: number, z: number, index: number, wide = false) => {
    stones.push({
      position: [x, 0.035 + (index % 3) * 0.006, z],
      rotation: ((index * 37) % 17) * 0.11,
      scale: [0.23 + (index % 4) * 0.025, 0.045 + (index % 2) * 0.008, (wide ? 0.205 : 0.17) + (index % 3) * 0.022],
    });
  };

  for (let index = 0; index < 28; index += 1) {
    const z = -10.4 + index * 0.8;
    const wave = Math.sin(index * 0.8) * 0.1;
    [-0.64, 0, 0.64].forEach((offset, lane) => addStone(offset + wave, z + (lane % 2) * 0.12, index * 3 + lane));
  }
  for (let index = 0; index < 27; index += 1) {
    const x = -10.4 + index * 0.8;
    const wave = Math.sin(index * 0.74) * 0.11;
    [-0.55, 0.55].forEach((offset, lane) => addStone(x + (lane % 2) * 0.1, -2.2 + offset + wave, 100 + index * 2 + lane, true));
  }
  for (let index = 0; index < 34; index += 1) {
    const angle = (index / 34) * Math.PI * 2;
    addStone(Math.cos(angle) * 3.42, 1 + Math.sin(angle) * 3.42, 200 + index, true);
  }
  return stones;
}

function PathStones() {
  const mesh = useRef<InstancedMesh>(null);
  const stones = useMemo(makePathStones, []);

  useLayoutEffect(() => {
    if (!mesh.current) return;
    stones.forEach((stone, index) => {
      dummy.position.set(...stone.position);
      dummy.rotation.set(0, stone.rotation, 0);
      dummy.scale.set(...stone.scale);
      dummy.updateMatrix();
      mesh.current?.setMatrixAt(index, dummy.matrix);
      mesh.current?.setColorAt(index, stoneColors[index % stoneColors.length]);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  }, [stones]);

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, stones.length]} castShadow receiveShadow>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#ffffff" roughness={0.98} />
    </instancedMesh>
  );
}

function SnowDrifts() {
  const mesh = useRef<InstancedMesh>(null);
  const drifts = useMemo(
    () => Array.from({ length: 52 }, (_, index) => {
      const angle = (index / 52) * Math.PI * 2 + Math.sin(index * 2.7) * 0.09;
      const radius = 9.5 + (index % 7) * 0.62;
      return {
        position: [Math.cos(angle) * radius, 0.02, Math.sin(angle) * radius] as [number, number, number],
        rotation: angle + Math.PI / 2,
        scale: [0.85 + (index % 5) * 0.22, 0.12 + (index % 4) * 0.035, 0.52 + (index % 3) * 0.19] as [number, number, number],
      };
    }),
    [],
  );

  useLayoutEffect(() => {
    if (!mesh.current) return;
    drifts.forEach((drift, index) => {
      dummy.position.set(...drift.position);
      dummy.rotation.set(0, drift.rotation, 0);
      dummy.scale.set(...drift.scale);
      dummy.updateMatrix();
      mesh.current?.setMatrixAt(index, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  }, [drifts]);

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, drifts.length]} castShadow receiveShadow>
      <sphereGeometry args={[1, 12, 8]} />
      <meshStandardMaterial color="#fcfeff" roughness={0.96} />
    </instancedMesh>
  );
}

function Footprints() {
  const mesh = useRef<InstancedMesh>(null);
  const prints = useMemo(
    () => Array.from({ length: 18 }, (_, index) => ({
      position: [((index % 2) * 2 - 1) * 0.16 + Math.sin(index * 0.8) * 0.035, 0.037, -7.2 + index * 0.42] as [number, number, number],
      rotation: ((index % 2) * 2 - 1) * 0.12,
    })),
    [],
  );

  useLayoutEffect(() => {
    if (!mesh.current) return;
    prints.forEach((print, index) => {
      dummy.position.set(...print.position);
      dummy.rotation.set(0, print.rotation, 0);
      dummy.scale.set(0.095, 0.012, 0.175);
      dummy.updateMatrix();
      mesh.current?.setMatrixAt(index, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  }, [prints]);

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, prints.length]} receiveShadow>
      <sphereGeometry args={[1, 9, 6]} />
      <meshStandardMaterial color="#9fc3d2" transparent opacity={0.38} roughness={1} depthWrite={false} />
    </instancedMesh>
  );
}

function Path({ position, size, rotation = 0 }: { position: [number, number, number]; size: [number, number]; rotation?: number }) {
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, rotation]} receiveShadow>
      <planeGeometry args={size} />
      <meshStandardMaterial color={VILLAGE_PALETTE.path} roughness={0.98} />
    </mesh>
  );
}

export function VillageGround() {
  return (
    <group>
      <mesh position={[0, -0.025, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[WORLD_HALF_SIZE * 2, WORLD_HALF_SIZE * 2, 24, 24]} />
        <meshStandardMaterial color={VILLAGE_PALETTE.snow} roughness={0.94} />
      </mesh>
      <Path position={[0, 0.003, 0.2]} size={[2.35, 22.5]} />
      <Path position={[0, 0.005, -2.2]} size={[21.5, 2.1]} rotation={Math.PI / 2} />
      <mesh position={[0, 0.009, 1]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[3.44, 48]} />
        <meshStandardMaterial color={VILLAGE_PALETTE.path} roughness={0.98} />
      </mesh>
      <PathStones />
      <SnowDrifts />
      <Footprints />
    </group>
  );
}
