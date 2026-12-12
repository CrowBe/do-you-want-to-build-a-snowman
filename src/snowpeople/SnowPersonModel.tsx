import { useMemo } from "react";
import type { SnowPersonLoadout, Vec3 } from "../game/types";
import { shapes, surfaces } from "../engine";
import { MaterialShape } from "../world/materials/MaterialShape";
import { signatureOf, type CharacterSignature } from "./building/identity";
import { getMaterial } from "./materials/materialDefinitions";

interface SnowPersonModelProps {
  loadout: Partial<SnowPersonLoadout>;
  snowLayers?: number;
}

/**
 * The snow friend itself.
 *
 * Nothing here is a fixed measurement any more: every position is derived from
 * the `signature` the loadout gives, so two friends wearing different parts are
 * also rolled differently, tinted differently and smiling differently. A draft
 * re-derives it on every change, which is why the half-built friend in the
 * snow circle visibly becomes somebody as parts go on.
 */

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
    <mesh
      position={[...position]}
      scale={[...scale]}
      rotation={[...rotation]}
      castShadow
      receiveShadow
      geometry={shapes.icosahedron(radius, 3)}
      material={surfaces.standard({ color, roughness: 0.92 })}
    />
  );
}

/** Where every part of a friend of this build sits. */
const proportionsOf = (signature: CharacterSignature) => {
  const { girth, stature, head } = signature;
  const headRadius = 0.39 * head;
  return {
    baseY: 0.54 * stature,
    bodyY: 1.22 * stature,
    headY: 1.84 * stature,
    baseRadius: 0.62 * girth,
    bodyRadius: 0.49 * girth,
    headRadius,
    /** The front of the face, where the eyes, mouth and nose sit. */
    faceZ: headRadius * 0.9,
    skirtY: 0.11 * stature,
    skirtRadius: 0.66 * girth,
  };
};

export function SnowPersonModel({ loadout, snowLayers = 3 }: SnowPersonModelProps) {
  const signature = useMemo(() => signatureOf(loadout), [loadout]);
  const shape = useMemo(() => proportionsOf(signature), [signature]);
  const [baseSnow, bodySnow, headSnow] = signature.snow;

  const nose = loadout.nose ? getMaterial(loadout.nose) : null;
  const leftArm = loadout.leftArm ? getMaterial(loadout.leftArm) : null;
  const rightArm = loadout.rightArm ? getMaterial(loadout.rightArm) : null;
  const headwear = loadout.headwear ? getMaterial(loadout.headwear) : null;
  const accessory = loadout.accessory ? getMaterial(loadout.accessory) : null;
  const hasHead = snowLayers >= 3;

  const eyeY = shape.headY + 0.1 * signature.head;
  const mouthY = shape.headY - 0.155 * signature.head;
  // Five coals, corners lifted: the curve deepens with the signature, so some
  // friends beam and others manage a polite little smile.
  const mouthCoals = [-1, -0.5, 0, 0.5, 1];

  return (
    <group>
      {snowLayers >= 1 ? (
        <>
          <Snowball
            position={[0, shape.baseY, 0]}
            radius={shape.baseRadius}
            scale={[1.07, 0.94, 1.01]}
            rotation={[0.03, 0.08, -0.035]}
            color={baseSnow}
          />
          <mesh
            position={[0, shape.skirtY, 0]}
            scale={[1, 0.2, 0.86]}
            castShadow
            receiveShadow
            geometry={shapes.sphere(shape.skirtRadius, 16, 8)}
            material={surfaces.standard({ color: bodySnow, roughness: 0.98 })}
          />
        </>
      ) : null}

      {snowLayers >= 2 ? (
        <Snowball
          position={[0.015, shape.bodyY, -0.01]}
          radius={shape.bodyRadius}
          scale={[1.03, 0.99, 0.97]}
          rotation={[-0.02, -0.12, 0.035]}
          color={bodySnow}
        />
      ) : null}

      {hasHead ? (
        <>
          <Snowball
            position={[-0.015, shape.headY, 0]}
            radius={shape.headRadius}
            scale={[1.01, 0.98, 1.02]}
            rotation={[0.02, 0.09, -0.025]}
            color={headSnow}
          />
          {[-1, 1].map((side) => (
            <group key={side}>
              <mesh
                position={[side * signature.eyeSpacing, eyeY, shape.faceZ]}
                scale={[0.82, 1, 0.4]}
                castShadow
                geometry={shapes.sphere(0.052, 10, 7)}
                material={surfaces.standard({ color: "#162f41", roughness: 0.48 })}
              />
              <mesh
                position={[side * (signature.eyeSpacing - 0.008), eyeY + 0.018, shape.faceZ + 0.036]}
                geometry={shapes.sphere(0.011, 6, 5)}
                material={surfaces.basic({ color: "#eef4f9" })}
              />
              {/* Rosy cheeks, on the friends whose combination earned them. */}
              {signature.cheeks ? (
                <mesh
                  position={[side * (signature.eyeSpacing + 0.12), eyeY - 0.14, shape.faceZ - 0.03]}
                  scale={[1.25, 0.85, 0.35]}
                  geometry={shapes.sphere(0.055, 9, 6)}
                  material={surfaces.standard({ color: signature.cheeks, roughness: 0.9 })}
                />
              ) : null}
            </group>
          ))}
          {mouthCoals.map((across) => (
            <mesh
              key={across}
              position={[
                across * signature.smileWidth,
                mouthY - (1 - Math.abs(across)) * signature.smileCurve * 2,
                shape.faceZ - 0.01,
              ]}
              castShadow
              geometry={shapes.sphere(0.023, 7, 5)}
              material={surfaces.standard({ color: "#263f4e", roughness: 0.72 })}
            />
          ))}
          {[[-0.27, 0.27, -0.03, 0.067], [0.2, 0.3, -0.06, 0.052]].map(([x, y, z, size], index) => (
            <mesh
              key={index}
              position={[x, shape.headY + y, z]}
              scale={[1.1, 0.7, 1]}
              castShadow
              geometry={shapes.sphere(size, 8, 6)}
              material={surfaces.standard({ color: headSnow, roughness: 1 })}
            />
          ))}
        </>
      ) : null}

      {nose ? (
        <group position={[0, shape.headY, shape.headRadius * 1.1]}>
          <MaterialShape model={nose.model} color={nose.color} accent={nose.accent} context="nose" />
        </group>
      ) : null}
      {leftArm ? (
        <group position={[-0.47 * signature.girth, shape.bodyY + 0.05, 0]}>
          <MaterialShape model={leftArm.model} color={leftArm.color} accent={leftArm.accent} context="arm" side="left" />
        </group>
      ) : null}
      {rightArm ? (
        <group position={[0.47 * signature.girth, shape.bodyY + 0.05, 0]}>
          <MaterialShape model={rightArm.model} color={rightArm.color} accent={rightArm.accent} context="arm" side="right" />
        </group>
      ) : null}
      {headwear ? (
        <group position={[0, shape.headY + (headwear.model === "woolHat" ? 0.25 : 0.34) * signature.head, 0]}>
          <MaterialShape model={headwear.model} color={headwear.color} accent={headwear.accent} context="headwear" />
        </group>
      ) : null}
      {accessory ? (
        <group position={accessory.model === "scarf" ? [0, shape.headY - shape.headRadius * 0.8, 0] : [0, shape.bodyY, shape.bodyRadius * 0.9]}>
          <MaterialShape model={accessory.model} color={accessory.color} accent={accessory.accent} context="accessory" />
        </group>
      ) : null}
    </group>
  );
}
