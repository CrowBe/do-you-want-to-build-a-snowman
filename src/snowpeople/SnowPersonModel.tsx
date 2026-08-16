import type { SnowPersonLoadout, Vec3 } from "../game/types";
import { MaterialShape } from "../world/materials/MaterialShape";
import { getMaterial } from "./materials/materialDefinitions";

interface SnowPersonModelProps {
  loadout: Partial<SnowPersonLoadout>;
  snowLayers?: number;
}

const BASE_Y = 0.54;
const BODY_Y = 1.22;
const HEAD_Y = 1.84;

function Snowball({
  position,
  radius,
  scale,
  rotation,
  color,
}: {
  position: Vec3;
  radius: number;
  scale: Vec3;
  rotation: Vec3;
  color: string;
}) {
  return (
    <mesh position={[...position]} scale={[...scale]} rotation={[...rotation]} castShadow receiveShadow>
      <icosahedronGeometry args={[radius, 3]} />
      <meshStandardMaterial color={color} roughness={0.92} />
    </mesh>
  );
}

export function SnowPersonModel({ loadout, snowLayers = 3 }: SnowPersonModelProps) {
  const nose = loadout.nose ? getMaterial(loadout.nose) : null;
  const leftArm = loadout.leftArm ? getMaterial(loadout.leftArm) : null;
  const rightArm = loadout.rightArm ? getMaterial(loadout.rightArm) : null;
  const headwear = loadout.headwear ? getMaterial(loadout.headwear) : null;
  const accessory = loadout.accessory ? getMaterial(loadout.accessory) : null;
  const hasHead = snowLayers >= 3;

  return (
    <group>
      {snowLayers >= 1 ? (
        <>
          <Snowball
            position={[0, BASE_Y, 0]}
            radius={0.62}
            scale={[1.07, 0.94, 1.01]}
            rotation={[0.03, 0.08, -0.035]}
            color="#f8fcff"
          />
          <mesh position={[0, 0.11, 0]} scale={[1, 0.2, 0.86]} castShadow receiveShadow>
            <sphereGeometry args={[0.66, 16, 8]} />
            <meshStandardMaterial color="#eaf5fa" roughness={0.98} />
          </mesh>
        </>
      ) : null}

      {snowLayers >= 2 ? (
        <Snowball
          position={[0.015, BODY_Y, -0.01]}
          radius={0.49}
          scale={[1.03, 0.99, 0.97]}
          rotation={[-0.02, -0.12, 0.035]}
          color="#f5fbfe"
        />
      ) : null}

      {hasHead ? (
        <>
          <Snowball
            position={[-0.015, HEAD_Y, 0]}
            radius={0.39}
            scale={[1.01, 0.98, 1.02]}
            rotation={[0.02, 0.09, -0.025]}
            color="#fbfdff"
          />
          {[-1, 1].map((side) => (
            <group key={side}>
              <mesh position={[side * 0.13, 1.94, 0.35]} scale={[0.82, 1, 0.4]} castShadow>
                <sphereGeometry args={[0.052, 10, 7]} />
                <meshStandardMaterial color="#162f41" roughness={0.48} />
              </mesh>
              <mesh position={[side * 0.122, 1.958, 0.386]}>
                <sphereGeometry args={[0.011, 6, 5]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
            </group>
          ))}
          {[-0.16, -0.08, 0, 0.08, 0.16].map((x, index) => (
            <mesh key={x} position={[x, 1.685 - Math.abs(index - 2) * 0.024, 0.345]} castShadow>
              <sphereGeometry args={[0.023, 7, 5]} />
              <meshStandardMaterial color="#263f4e" roughness={0.72} />
            </mesh>
          ))}
          {[[-0.27, 2.11, -0.03, 0.067], [0.2, 2.14, -0.06, 0.052]].map(([x, y, z, size], index) => (
            <mesh key={index} position={[x, y, z]} scale={[1.1, 0.7, 1]} castShadow>
              <sphereGeometry args={[size, 8, 6]} />
              <meshStandardMaterial color="#ffffff" roughness={1} />
            </mesh>
          ))}
        </>
      ) : null}

      {nose ? (
        <group position={[0, 1.84, 0.43]}>
          <MaterialShape model={nose.model} color={nose.color} accent={nose.accent} context="nose" />
        </group>
      ) : null}
      {leftArm ? (
        <group position={[-0.47, 1.27, 0]}>
          <MaterialShape model={leftArm.model} color={leftArm.color} accent={leftArm.accent} context="arm" side="left" />
        </group>
      ) : null}
      {rightArm ? (
        <group position={[0.47, 1.27, 0]}>
          <MaterialShape model={rightArm.model} color={rightArm.color} accent={rightArm.accent} context="arm" side="right" />
        </group>
      ) : null}
      {headwear ? (
        <group position={[0, 2.18, 0]}>
          <MaterialShape model={headwear.model} color={headwear.color} accent={headwear.accent} context="headwear" />
        </group>
      ) : null}
      {accessory ? (
        <group position={[0, 1.22, 0.44]}>
          <MaterialShape model={accessory.model} color={accessory.color} accent={accessory.accent} context="accessory" />
        </group>
      ) : null}
    </group>
  );
}
