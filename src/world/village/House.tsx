import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { AdditiveBlending, type Group } from "three";
import type { Vec3 } from "../../game/types";
import { PooledLight } from "../../rendering/PointLightPool";
import { shapes, surfaces } from "../../rendering/sharedSurfaces";
import { getGlowTexture, getSmokeTexture } from "../../rendering/proceduralTextures";

interface HouseProps {
  position: Vec3;
  rotation?: number;
  wallColor: string;
  roofColor: string;
  doorColor: string;
  variant?: 0 | 1 | 2 | 3;
}

const bodyGeometry = new RoundedBoxGeometry(3.5, 2.55, 3.05, 3, 0.13);
const doorGeometry = new RoundedBoxGeometry(0.78, 1.58, 0.11, 3, 0.12);
const stepGeometry = new RoundedBoxGeometry(1.42, 0.2, 0.52, 2, 0.08);
const roofGeometry = new RoundedBoxGeometry(2.3, 0.2, 3.95, 2, 0.09);
// Sits slightly short of the eave so the roof's fascia still shows under the
// snow, then gets a rolled lip and a ridge capsule on top of it. Covering the
// roof completely just turns the house into a white blob.
const snowRoofGeometry = new RoundedBoxGeometry(2.05, 0.26, 4.06, 4, 0.12);

/** Soft additive halo, used to make lamps and windows actually feel lit. */
function Glow({ position, scale = 1, opacity = 0.8 }: { position: Vec3; scale?: number; opacity?: number }) {
  const texture = useMemo(() => getGlowTexture(), []);
  return (
    <sprite
      position={position}
      scale={[scale, scale, scale]}
      material={surfaces.sprite({
        map: texture,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: AdditiveBlending,
        fog: false,
        toneMapped: false,
      })}
    />
  );
}

/** Melt-and-refreeze drips hanging off the eaves. */
function Icicles({ side }: { side: -1 | 1 }) {
  const drips = useMemo(
    () => Array.from({ length: 9 }, (_, index) => ({
      z: -1.72 + index * 0.43,
      length: 0.12 + ((index * 7) % 5) * 0.055,
      radius: 0.028 + ((index * 3) % 4) * 0.006,
    })),
    [],
  );

  return (
    <group>
      {drips.map((drip) => (
        <mesh
          key={drip.z}
          position={[side * 1.94, 2.5 - drip.length / 2, drip.z]}
          rotation={[Math.PI, 0, 0]}
          castShadow
          geometry={shapes.cone(drip.radius, drip.length, 5)}
          material={surfaces.standard({
            color: "#dceef8",
            roughness: 0.24,
            metalness: 0.02,
            transparent: true,
            opacity: 0.82,
          })}
        />
      ))}
    </group>
  );
}

function ChimneySmoke() {
  const group = useRef<Group>(null);
  const texture = useMemo(() => getSmokeTexture(), []);

  useFrame(({ clock }) => {
    if (!group.current) return;
    group.current.children.forEach((puff, index) => {
      const rise = (clock.elapsedTime * 0.19 + index * 0.36) % 1.8;
      const life = rise / 1.8;
      puff.position.y = rise;
      puff.position.x = Math.sin(clock.elapsedTime * 0.34 + index * 1.7) * (0.05 + rise * 0.1);
      puff.position.z = Math.cos(clock.elapsedTime * 0.21 + index) * 0.05;
      // Grow and fade as it climbs, so puffs dissolve instead of popping out.
      const size = 0.22 + life * 0.55;
      puff.scale.set(size, size, size);
      const material = (puff as unknown as { material: { opacity: number } }).material;
      material.opacity = Math.sin(Math.min(1, life * 3.2) * Math.PI * 0.5) * (1 - life) * 0.85;
    });
  });

  return (
    <group ref={group} position={[0, 1.02, 0]}>
      {/* Each puff fades on its own clock, so these materials must stay private —
          written as JSX rather than taken from `surfaces`. Shared, every chimney
          in the village would pulse in unison. */}
      {[0, 1, 2, 3, 4].map((index) => (
        <sprite key={index}>
          <spriteMaterial map={texture} transparent depthWrite={false} opacity={0} fog />
        </sprite>
      ))}
    </group>
  );
}

function Window({ position, rotation = [0, 0, 0], round = false }: { position: Vec3; rotation?: Vec3; round?: boolean }) {
  const bars = surfaces.standard({ color: round ? "#fff0c9" : "#fff4db", roughness: 0.75 });
  return (
    <group position={position} rotation={rotation}>
      {round ? (
        <>
          <mesh
            castShadow
            geometry={shapes.cylinder(0.4, 0.4, 0.13, 20)}
            material={surfaces.standard({ color: "#694b39", roughness: 0.82 })}
          />
          <mesh
            position={[0, -0.072, 0]}
            geometry={shapes.cylinder(0.29, 0.29, 0.035, 20)}
            material={surfaces.standard({
              color: "#ffdc9b",
              emissive: "#ffab3c",
              emissiveIntensity: 2.1,
              roughness: 0.28,
            })}
          />
          <Glow position={[0, -0.16, 0]} scale={0.72} opacity={0.34} />
          <mesh position={[0, -0.097, 0]} geometry={shapes.box(0.045, 0.61, 0.05)} material={bars} />
          <mesh position={[0, -0.098, 0]} rotation={[0, 0, Math.PI / 2]} geometry={shapes.box(0.045, 0.61, 0.05)} material={bars} />
        </>
      ) : (
        <>
          <mesh
            castShadow
            geometry={shapes.box(0.88, 0.88, 0.12)}
            material={surfaces.standard({ color: "#76543e", roughness: 0.86 })}
          />
          <mesh
            position={[0, 0, 0.072]}
            geometry={shapes.box(0.68, 0.68, 0.055)}
            material={surfaces.standard({
              color: "#ffd98f",
              emissive: "#f6a63a",
              emissiveIntensity: 1.9,
              roughness: 0.32,
            })}
          />
          <Glow position={[0, 0, 0.18]} scale={0.8} opacity={0.32} />
          <mesh position={[0, 0, 0.112]} geometry={shapes.box(0.055, 0.73, 0.05)} material={bars} />
          <mesh position={[0, 0, 0.112]} geometry={shapes.box(0.73, 0.055, 0.05)} material={bars} />
          <mesh
            position={[0, -0.5, 0.09]}
            scale={[1.2, 0.28, 0.9]}
            castShadow
            geometry={shapes.sphere(0.42, 12, 7)}
            material={surfaces.standard({ color: "#ebf1f7", roughness: 0.98 })}
          />
        </>
      )}
    </group>
  );
}

function Foundation() {
  return (
    <group>
      {Array.from({ length: 9 }, (_, index) => {
        const x = -1.55 + index * 0.39;
        return (
          <mesh
            key={`front-${index}`}
            position={[x, 0.18 + (index % 2) * 0.035, 1.57]}
            scale={[0.31 + (index % 3) * 0.035, 0.19, 0.2]}
            rotation={[0, index * 0.37, 0]}
            castShadow
            receiveShadow
            geometry={shapes.dodecahedron(1, 0)}
            material={surfaces.standard({ color: index % 2 ? "#8c8b82" : "#a4a096", roughness: 1 })}
          />
        );
      })}
      {[-1, 1].flatMap((side) => Array.from({ length: 7 }, (_, index) => (
        <mesh
          key={`${side}-${index}`}
          position={[side * 1.77, 0.18 + (index % 2) * 0.025, -1.25 + index * 0.4]}
          scale={[0.2, 0.18, 0.31]}
          rotation={[0, index * 0.31, 0]}
          castShadow
          receiveShadow
          geometry={shapes.dodecahedron(1, 0)}
          material={surfaces.standard({ color: (index + side) % 2 ? "#97958c" : "#aaa69c", roughness: 1 })}
        />
      )))}
    </group>
  );
}

function Lantern({ position }: { position: Vec3 }) {
  return (
    <group position={position}>
      <mesh
        castShadow
        geometry={shapes.box(0.08, 0.52, 0.08)}
        material={surfaces.standard({ color: "#4f463d", metalness: 0.18, roughness: 0.65 })}
      />
      <mesh
        position={[0, -0.31, 0]}
        castShadow
        geometry={shapes.box(0.3, 0.08, 0.25)}
        material={surfaces.standard({ color: "#443c35", metalness: 0.2, roughness: 0.62 })}
      />
      <mesh
        position={[0, -0.14, 0]}
        geometry={shapes.box(0.22, 0.28, 0.18)}
        material={surfaces.standard({
          color: "#ffd990",
          emissive: "#ffad3b",
          emissiveIntensity: 2.4,
          transparent: true,
          opacity: 0.9,
          roughness: 0.22,
        })}
      />
      <Glow position={[0, -0.14, 0.06]} scale={0.6} opacity={0.6} />
      <PooledLight position={[0, -0.3, 0.18]} color="#ffbd62" intensity={1.5} distance={4.2} />
    </group>
  );
}

export function House({ position, rotation = 0, wallColor, roofColor, doorColor, variant = 0 }: HouseProps) {
  const trimColor = variant % 2 ? "#f1dfbf" : "#ead1ad";

  return (
    <RigidBody type="fixed" colliders={false} position={[...position]} rotation={[0, rotation, 0]}>
      <CuboidCollider args={[1.75, 1.4, 1.55]} position={[0, 1.4, 0]} />
      <group rotation={[0, (variant - 1.5) * 0.012, 0]}>
        <mesh
          position={[0, 1.31, 0]}
          castShadow
          receiveShadow
          geometry={bodyGeometry}
          material={surfaces.standard({ color: wallColor, roughness: 0.88 })}
        />
        <Foundation />

        {Array.from({ length: 7 }, (_, index) => (
          <mesh
            key={index}
            position={[0, 0.5 + index * 0.31, 1.543]}
            castShadow
            geometry={shapes.box(3.1, 0.035, 0.035)}
            material={surfaces.standard({ color: trimColor, roughness: 1, transparent: true, opacity: 0.42 })}
          />
        ))}
        {[-1.62, 1.62].map((x) => (
          <mesh
            key={x}
            position={[x, 1.48, 1.59]}
            castShadow
            geometry={shapes.box(0.13, 2.1, 0.15)}
            material={surfaces.standard({ color: "#79563e", roughness: 0.92 })}
          />
        ))}

        {([-1, 1] as const).map((side) => (
          <group key={side}>
            <mesh
              position={[side * 0.92, 3.18, 0]}
              rotation={[0, 0, side * -0.55]}
              castShadow
              receiveShadow
              geometry={roofGeometry}
              material={surfaces.standard({ color: roofColor, roughness: 0.82 })}
            />
            <mesh
              position={[side * 0.82, 3.36, -0.02]}
              rotation={[0, 0, side * -0.55]}
              castShadow
              receiveShadow
              geometry={snowRoofGeometry}
              material={surfaces.standard({ color: "#eaf1f7", roughness: 0.96 })}
            />
            {[-1.15, -0.38, 0.38, 1.15].map((z) => (
              <mesh
                key={z}
                position={[side * 0.93, 3.22, z]}
                rotation={[0, 0, side * -0.55]}
                castShadow
                geometry={shapes.box(2.18, 0.045, 0.055)}
                material={surfaces.standard({ color: "#503d35", roughness: 0.9, transparent: true, opacity: 0.42 })}
              />
            ))}
            {/* Rolled lip where the snow curls over the eave — the single
                detail that turns a flat slab into a pillow of snow. */}
            <mesh
              position={[side * 1.7, 2.79, -0.02]}
              rotation={[Math.PI / 2, 0, 0]}
              castShadow
              receiveShadow
              geometry={shapes.capsule(0.095, 3.86, 4, 8)}
              material={surfaces.standard({ color: "#eef4f9", roughness: 0.97 })}
            />
            <Icicles side={side} />
          </group>
        ))}
        {/* Snow ridge sitting along the peak. */}
        <mesh
          position={[0, 3.99, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          castShadow
          receiveShadow
          geometry={shapes.capsule(0.145, 3.62, 4, 10)}
          material={surfaces.standard({ color: "#f0f5fa", roughness: 0.97 })}
        />
        <mesh
          position={[0, 3.82, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          castShadow
          geometry={shapes.cylinder(0.095, 0.095, 3.95, 8)}
          material={surfaces.standard({ color: "#694a37", roughness: 0.92 })}
        />
        <mesh
          position={[0, 3.91, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          castShadow
          geometry={shapes.cylinder(0.12, 0.14, 3.7, 8)}
          material={surfaces.standard({ color: "#e8eff6", roughness: 1 })}
        />

        <mesh
          position={[0, 3.05, 1.565]}
          rotation={[Math.PI / 2, 0, Math.PI / 2]}
          castShadow
          geometry={shapes.cylinder(1.02, 1.02, 0.1, 3)}
          material={surfaces.standard({ color: wallColor, roughness: 0.9 })}
        />
        {variant === 2 ? <Window position={[0, 3.12, 1.64]} rotation={[Math.PI / 2, 0, 0]} round /> : null}

        <group position={[0, 0.81, 1.59]}>
          <mesh castShadow geometry={doorGeometry} material={surfaces.standard({ color: doorColor, roughness: 0.78 })} />
          {Array.from({ length: 4 }, (_, index) => (
            <mesh
              key={index}
              position={[-0.26 + index * 0.175, 0, 0.071]}
              geometry={shapes.box(0.025, 1.3, 0.025)}
              material={surfaces.standard({ color: "#5c4639", roughness: 0.92, transparent: true, opacity: 0.5 })}
            />
          ))}
          <mesh
            position={[0.24, 0, 0.11]}
            geometry={shapes.sphere(0.06, 10, 7)}
            material={surfaces.standard({ color: "#f7c95c", metalness: 0.5, roughness: 0.3 })}
          />
          <mesh
            position={[0, 0.12, 0.12]}
            rotation={[Math.PI / 2, 0, 0]}
            geometry={shapes.torus(0.2, 0.035, 6, 16)}
            material={surfaces.standard({ color: "#4d7d55", roughness: 0.95 })}
          />
        </group>
        <mesh
          position={[0, 0.12, 1.88]}
          castShadow
          receiveShadow
          geometry={stepGeometry}
          material={surfaces.standard({ color: "#8b765f", roughness: 0.94 })}
        />
        <mesh
          position={[0, 0.27, 1.71]}
          castShadow
          receiveShadow
          scale={[0.84, 1, 0.72]}
          geometry={stepGeometry}
          material={surfaces.standard({ color: "#9a8268", roughness: 0.94 })}
        />

        <Window position={[-1.08, 1.63, 1.61]} />
        <Window position={[1.08, 1.63, 1.61]} />
        <Window position={[-1.79, 1.67, -0.45]} rotation={[0, -Math.PI / 2, 0]} />
        {variant !== 3 ? <Window position={[1.79, 1.67, 0.32]} rotation={[0, Math.PI / 2, 0]} /> : null}

        <Lantern position={[0.61, 1.86, 1.77]} />

        <group position={[variant === 1 ? -1.05 : 1.12, 3.5, -0.42]} rotation={[0, variant * 0.08, 0]}>
          <mesh
            castShadow
            geometry={shapes.box(0.5, 1.7, 0.54)}
            material={surfaces.standard({ color: variant === 3 ? "#766d66" : "#a9614f", roughness: 0.94 })}
          />
          {Array.from({ length: 4 }, (_, index) => (
            <mesh
              key={index}
              position={[0, -0.57 + index * 0.38, 0.28]}
              geometry={shapes.box(0.52, 0.06, 0.035)}
              material={surfaces.standard({ color: "#74483d", roughness: 1 })}
            />
          ))}
          <mesh
            position={[0, 0.88, 0]}
            scale={[0.78, 0.3, 0.82]}
            castShadow
            geometry={shapes.sphere(0.43, 14, 8)}
            material={surfaces.standard({ color: "#ecf2f8", roughness: 1 })}
          />
          <ChimneySmoke />
        </group>

        {variant === 3 ? (
          <group position={[-1.18, 2.58, 1.65]}>
            <mesh
              position={[0, 0.14, 0]}
              rotation={[0, 0, Math.PI / 4]}
              castShadow
              geometry={shapes.box(0.9, 0.9, 0.5)}
              material={surfaces.standard({ color: roofColor, roughness: 0.84 })}
            />
            <Window position={[0, -0.06, 0.28]} rotation={[Math.PI / 2, 0, 0]} round />
          </group>
        ) : null}
      </group>
    </RigidBody>
  );
}
