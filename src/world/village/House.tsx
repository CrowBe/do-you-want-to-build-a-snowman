import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Group } from "three";
import type { Vec3 } from "../../game/types";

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
const roofGeometry = new RoundedBoxGeometry(2.24, 0.18, 3.82, 2, 0.08);
const snowRoofGeometry = new RoundedBoxGeometry(2.32, 0.22, 3.9, 3, 0.11);

function ChimneySmoke() {
  const group = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (!group.current) return;
    group.current.children.forEach((puff, index) => {
      const rise = (clock.elapsedTime * 0.16 + index * 0.43) % 1.35;
      puff.position.y = rise;
      puff.position.x = Math.sin(clock.elapsedTime * 0.34 + index * 1.7) * (0.06 + rise * 0.08);
      puff.position.z = Math.cos(clock.elapsedTime * 0.21 + index) * 0.035;
      const size = 0.1 + rise * 0.17;
      puff.scale.set(size * 1.25, size, size);
    });
  });

  return (
    <group ref={group} position={[0, 1.02, 0]}>
      {[0, 1, 2].map((index) => (
        <mesh key={index}>
          <sphereGeometry args={[1, 9, 6]} />
          <meshBasicMaterial color="#eaf2f3" transparent opacity={0.24 - index * 0.035} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

function Window({ position, rotation = [0, 0, 0], round = false }: { position: Vec3; rotation?: Vec3; round?: boolean }) {
  return (
    <group position={position} rotation={rotation}>
      {round ? (
        <>
          <mesh castShadow>
            <cylinderGeometry args={[0.4, 0.4, 0.13, 20]} />
            <meshStandardMaterial color="#694b39" roughness={0.82} />
          </mesh>
          <mesh position={[0, -0.072, 0]}>
            <cylinderGeometry args={[0.29, 0.29, 0.035, 20]} />
            <meshStandardMaterial color="#f8cb73" emissive="#f6a83d" emissiveIntensity={1.35} roughness={0.28} />
          </mesh>
          <mesh position={[0, -0.097, 0]}><boxGeometry args={[0.045, 0.61, 0.05]} /><meshStandardMaterial color="#fff0c9" roughness={0.75} /></mesh>
          <mesh position={[0, -0.098, 0]} rotation={[0, 0, Math.PI / 2]}><boxGeometry args={[0.045, 0.61, 0.05]} /><meshStandardMaterial color="#fff0c9" roughness={0.75} /></mesh>
        </>
      ) : (
        <>
          <mesh castShadow>
            <boxGeometry args={[0.88, 0.88, 0.12]} />
            <meshStandardMaterial color="#76543e" roughness={0.86} />
          </mesh>
          <mesh position={[0, 0, 0.072]}>
            <boxGeometry args={[0.68, 0.68, 0.055]} />
            <meshStandardMaterial color="#f7d48a" emissive="#f2a93c" emissiveIntensity={1.15} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0, 0.112]}><boxGeometry args={[0.055, 0.73, 0.05]} /><meshStandardMaterial color="#fff4db" roughness={0.75} /></mesh>
          <mesh position={[0, 0, 0.112]}><boxGeometry args={[0.73, 0.055, 0.05]} /><meshStandardMaterial color="#fff4db" roughness={0.75} /></mesh>
          <mesh position={[0, -0.5, 0.09]} scale={[1.2, 0.28, 0.9]} castShadow>
            <sphereGeometry args={[0.42, 12, 7]} />
            <meshStandardMaterial color="#f9fdff" roughness={0.98} />
          </mesh>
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
          <mesh key={`front-${index}`} position={[x, 0.18 + (index % 2) * 0.035, 1.57]} scale={[0.31 + (index % 3) * 0.035, 0.19, 0.2]} rotation={[0, index * 0.37, 0]} castShadow receiveShadow>
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color={index % 2 ? "#8c8b82" : "#a4a096"} roughness={1} />
          </mesh>
        );
      })}
      {[-1, 1].flatMap((side) => Array.from({ length: 7 }, (_, index) => (
        <mesh key={`${side}-${index}`} position={[side * 1.77, 0.18 + (index % 2) * 0.025, -1.25 + index * 0.4]} scale={[0.2, 0.18, 0.31]} rotation={[0, index * 0.31, 0]} castShadow receiveShadow>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={(index + side) % 2 ? "#97958c" : "#aaa69c"} roughness={1} />
        </mesh>
      )))}
    </group>
  );
}

function Lantern({ position }: { position: Vec3 }) {
  return (
    <group position={position}>
      <mesh castShadow><boxGeometry args={[0.08, 0.52, 0.08]} /><meshStandardMaterial color="#4f463d" metalness={0.18} roughness={0.65} /></mesh>
      <mesh position={[0, -0.31, 0]} castShadow><boxGeometry args={[0.3, 0.08, 0.25]} /><meshStandardMaterial color="#443c35" metalness={0.2} roughness={0.62} /></mesh>
      <mesh position={[0, -0.14, 0]}>
        <boxGeometry args={[0.22, 0.28, 0.18]} />
        <meshStandardMaterial color="#ffd990" emissive="#ffad3b" emissiveIntensity={2.4} transparent opacity={0.9} roughness={0.22} />
      </mesh>
      <pointLight position={[0, -0.14, 0.18]} color="#ffbd62" intensity={0.7} distance={3.2} decay={2} />
    </group>
  );
}

export function House({ position, rotation = 0, wallColor, roofColor, doorColor, variant = 0 }: HouseProps) {
  const trimColor = variant % 2 ? "#f1dfbf" : "#ead1ad";

  return (
    <RigidBody type="fixed" colliders={false} position={[...position]} rotation={[0, rotation, 0]}>
      <CuboidCollider args={[1.75, 1.4, 1.55]} position={[0, 1.4, 0]} />
      <group rotation={[0, (variant - 1.5) * 0.012, 0]}>
        <mesh position={[0, 1.31, 0]} castShadow receiveShadow>
          <primitive attach="geometry" object={bodyGeometry} />
          <meshStandardMaterial color={wallColor} roughness={0.88} />
        </mesh>
        <Foundation />

        {Array.from({ length: 7 }, (_, index) => (
          <mesh key={index} position={[0, 0.5 + index * 0.31, 1.543]} castShadow>
            <boxGeometry args={[3.1, 0.035, 0.035]} />
            <meshStandardMaterial color={trimColor} roughness={1} transparent opacity={0.42} />
          </mesh>
        ))}
        {[-1.62, 1.62].map((x) => (
          <mesh key={x} position={[x, 1.48, 1.59]} castShadow>
            <boxGeometry args={[0.13, 2.1, 0.15]} />
            <meshStandardMaterial color="#79563e" roughness={0.92} />
          </mesh>
        ))}

        {([-1, 1] as const).map((side) => (
          <group key={side}>
            <mesh position={[side * 0.92, 3.18, 0]} rotation={[0, 0, side * -0.55]} castShadow receiveShadow>
              <primitive attach="geometry" object={roofGeometry} />
              <meshStandardMaterial color={roofColor} roughness={0.82} />
            </mesh>
            <mesh position={[side * 0.91, 3.34, -0.02]} rotation={[0, 0, side * -0.55]} castShadow receiveShadow>
              <primitive attach="geometry" object={snowRoofGeometry} />
              <meshStandardMaterial color="#f9fcff" roughness={0.96} />
            </mesh>
            {[-1.15, -0.38, 0.38, 1.15].map((z) => (
              <mesh key={z} position={[side * 0.93, 3.22, z]} rotation={[0, 0, side * -0.55]} castShadow>
                <boxGeometry args={[2.18, 0.045, 0.055]} />
                <meshStandardMaterial color="#503d35" roughness={0.9} transparent opacity={0.42} />
              </mesh>
            ))}
          </group>
        ))}
        <mesh position={[0, 3.82, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.095, 0.095, 3.95, 8]} />
          <meshStandardMaterial color="#694a37" roughness={0.92} />
        </mesh>
        <mesh position={[0, 3.91, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.14, 3.7, 8]} />
          <meshStandardMaterial color="#f7fbff" roughness={1} />
        </mesh>

        <mesh position={[0, 3.05, 1.565]} rotation={[Math.PI / 2, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[1.02, 1.02, 0.1, 3]} />
          <meshStandardMaterial color={wallColor} roughness={0.9} />
        </mesh>
        {variant === 2 ? <Window position={[0, 3.12, 1.64]} rotation={[Math.PI / 2, 0, 0]} round /> : null}

        <group position={[0, 0.81, 1.59]}>
          <mesh castShadow>
            <primitive attach="geometry" object={doorGeometry} />
            <meshStandardMaterial color={doorColor} roughness={0.78} />
          </mesh>
          {Array.from({ length: 4 }, (_, index) => (
            <mesh key={index} position={[-0.26 + index * 0.175, 0, 0.071]}>
              <boxGeometry args={[0.025, 1.3, 0.025]} />
              <meshStandardMaterial color="#5c4639" roughness={0.92} transparent opacity={0.5} />
            </mesh>
          ))}
          <mesh position={[0.24, 0, 0.11]}><sphereGeometry args={[0.06, 10, 7]} /><meshStandardMaterial color="#f7c95c" metalness={0.5} roughness={0.3} /></mesh>
          <mesh position={[0, 0.12, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.2, 0.035, 6, 16]} />
            <meshStandardMaterial color="#4d7d55" roughness={0.95} />
          </mesh>
        </group>
        <mesh position={[0, 0.12, 1.88]} castShadow receiveShadow>
          <primitive attach="geometry" object={stepGeometry} />
          <meshStandardMaterial color="#8b765f" roughness={0.94} />
        </mesh>
        <mesh position={[0, 0.27, 1.71]} castShadow receiveShadow scale={[0.84, 1, 0.72]}>
          <primitive attach="geometry" object={stepGeometry} />
          <meshStandardMaterial color="#9a8268" roughness={0.94} />
        </mesh>

        <Window position={[-1.08, 1.63, 1.61]} />
        <Window position={[1.08, 1.63, 1.61]} />
        <Window position={[-1.79, 1.67, -0.45]} rotation={[0, -Math.PI / 2, 0]} />
        {variant !== 3 ? <Window position={[1.79, 1.67, 0.32]} rotation={[0, Math.PI / 2, 0]} /> : null}

        <Lantern position={[0.61, 1.86, 1.77]} />

        <group position={[variant === 1 ? -1.05 : 1.12, 3.5, -0.42]} rotation={[0, variant * 0.08, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.5, 1.7, 0.54]} />
            <meshStandardMaterial color={variant === 3 ? "#766d66" : "#a9614f"} roughness={0.94} />
          </mesh>
          {Array.from({ length: 4 }, (_, index) => (
            <mesh key={index} position={[0, -0.57 + index * 0.38, 0.28]}>
              <boxGeometry args={[0.52, 0.06, 0.035]} />
              <meshStandardMaterial color="#74483d" roughness={1} />
            </mesh>
          ))}
          <mesh position={[0, 0.91, 0]} scale={[1.15, 0.22, 1.15]} castShadow>
            <sphereGeometry args={[0.43, 12, 7]} />
            <meshStandardMaterial color="#fbfdff" roughness={1} />
          </mesh>
          <ChimneySmoke />
        </group>

        {variant === 3 ? (
          <group position={[-1.18, 2.58, 1.65]}>
            <mesh position={[0, 0.14, 0]} rotation={[0, 0, Math.PI / 4]} castShadow>
              <boxGeometry args={[0.9, 0.9, 0.5]} />
              <meshStandardMaterial color={roofColor} roughness={0.84} />
            </mesh>
            <Window position={[0, -0.06, 0.28]} rotation={[Math.PI / 2, 0, 0]} round />
          </group>
        ) : null}
      </group>
    </RigidBody>
  );
}
