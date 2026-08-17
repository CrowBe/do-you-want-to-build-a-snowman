import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import type { Group } from "three";
import type { VillageSegmentState } from "../../../game/types";
import { PooledLight } from "../../../rendering/PointLightPool";
import {
  Crate,
  Glow,
  IceSheet,
  LanternPost,
  RisingPiece,
  SnowPlatform,
} from "../segmentKit";

/**
 * The harbour: the village's creek, caught mid-thaw and frozen solid. Everything
 * here is a boat's world stopped in place — a hull locked in the ice, pots that
 * will not be hauled again this winter, and a lamp somebody still keeps lit.
 */

/**
 * A rowing boat, frozen at a list with snow drifted into it.
 *
 * A capsule's axis runs up the Y, so the hull is laid over onto its side and
 * squeezed narrow — upright it is a barrel, not a boat.
 */
function FrozenBoat() {
  return (
    <group>
      <group position={[0, 0.42, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.66, 1, 0.62]}>
        <mesh castShadow receiveShadow>
          <capsuleGeometry args={[0.52, 1.7, 6, 14]} />
          <meshStandardMaterial color="#c9614f" roughness={0.9} />
        </mesh>
        {/* Darker inner shell, sunk a little, so the hull reads as open. */}
        <mesh position={[0, 0, 0.16]} scale={[0.84, 0.94, 0.84]}>
          <capsuleGeometry args={[0.5, 1.62, 5, 12]} />
          <meshStandardMaterial color="#7d4c35" roughness={0.96} />
        </mesh>
      </group>
      {/* Gunwale rails down each side, thwarts across, and the winter's snow. */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.33, 0.66, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <capsuleGeometry args={[0.05, 1.72, 4, 8]} />
          <meshStandardMaterial color="#e5dccb" roughness={0.92} />
        </mesh>
      ))}
      {[-0.52, 0.44].map((z) => (
        <mesh key={z} position={[0, 0.62, z]} castShadow>
          <boxGeometry args={[0.72, 0.07, 0.2]} />
          <meshStandardMaterial color="#9e6b4a" roughness={0.95} />
        </mesh>
      ))}
      <mesh position={[0, 0.6, -0.06]} scale={[0.3, 0.08, 0.86]} castShadow>
        <sphereGeometry args={[1, 12, 8]} />
        <meshStandardMaterial color="#eef4f9" roughness={1} />
      </mesh>
      {/* An oar left leaning over the side. */}
      <mesh position={[0.4, 0.78, 0.24]} rotation={[0.42, 0.3, 0.95]} castShadow>
        <cylinderGeometry args={[0.032, 0.042, 1.6, 7]} />
        <meshStandardMaterial color="#b1855c" roughness={0.94} />
      </mesh>
      <mesh position={[0.94, 0.3, 0.6]} rotation={[0.42, 0.3, 0.95]} scale={[1, 1, 0.26]} castShadow>
        <sphereGeometry args={[0.19, 10, 7]} />
        <meshStandardMaterial color="#b1855c" roughness={0.94} />
      </mesh>
    </group>
  );
}

/** Fishing hut up on stilts over the shore ice, lamp burning inside. */
function FishingHut() {
  return (
    <group>
      {([[-0.8, -0.7], [0.8, -0.7], [-0.8, 0.7], [0.8, 0.7]] as const).map(([x, z]) => (
        <mesh key={`${x}-${z}`} position={[x, 0.3, z]} castShadow>
          <cylinderGeometry args={[0.1, 0.12, 0.6, 7]} />
          <meshStandardMaterial color="#5f4433" roughness={0.98} />
        </mesh>
      ))}
      <mesh position={[0, 0.66, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.1, 0.14, 1.9]} />
        <meshStandardMaterial color="#7d5738" roughness={0.95} />
      </mesh>
      <mesh position={[0, 1.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.9, 1.4, 1.7]} />
        <meshStandardMaterial color="#5d7f8c" roughness={0.94} />
      </mesh>
      {[0.95, 1.35, 1.75].map((y) => (
        <mesh key={y} position={[0, y, -0.86]} castShadow>
          <boxGeometry args={[1.92, 0.06, 0.04]} />
          <meshStandardMaterial color="#4a6874" roughness={1} />
        </mesh>
      ))}
      <mesh position={[0, 2.24, 0]} rotation={[0, 0, 0]} castShadow>
        <boxGeometry args={[2.2, 0.22, 2]} />
        <meshStandardMaterial color="#3f5c68" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.4, 0]} scale={[1.08, 0.16, 1]} castShadow>
        <sphereGeometry args={[1, 14, 9]} />
        <meshStandardMaterial color="#eef4f9" roughness={1} />
      </mesh>
      <group position={[0, 1.5, -0.87]}>
        <mesh castShadow><boxGeometry args={[0.6, 0.6, 0.08]} /><meshStandardMaterial color="#3f5c68" roughness={0.9} /></mesh>
        <mesh position={[0, 0, -0.05]}>
          <boxGeometry args={[0.44, 0.44, 0.05]} />
          <meshStandardMaterial color="#ffd98f" emissive="#f6a63a" emissiveIntensity={2.2} roughness={0.3} />
        </mesh>
        <Glow position={[0, 0, -0.18]} color="#ffc46a" scale={1.2} opacity={0.44} />
        <PooledLight position={[0, 0, -0.5]} color="#ffbd62" intensity={1.8} distance={5} />
      </group>
      {/* Net hung out to dry along one wall. */}
      {Array.from({ length: 6 }, (_, index) => (
        <mesh key={index} position={[0.98, 1.55 - (index % 2) * 0.1, -0.6 + index * 0.24]} rotation={[0, 0, 0.2]} castShadow>
          <torusGeometry args={[0.16, 0.014, 4, 10]} />
          <meshStandardMaterial color="#c7bfa6" roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

/** The harbour lamp: taller than anything else here, and never out. */
function HarbourLamp() {
  const halo = useRef<Group>(null);
  useFrame(({ clock }) => {
    // A slow breathing pulse, like a light seen through moving sea mist.
    if (halo.current) halo.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 0.9) * 0.08);
  });

  return (
    <group>
      <mesh position={[0, 0.24, 0]} scale={[1, 0.5, 1]} castShadow receiveShadow>
        <cylinderGeometry args={[0.52, 0.62, 0.9, 8]} />
        <meshStandardMaterial color="#8d8b80" roughness={1} flatShading />
      </mesh>
      <mesh position={[0, 1.5, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.19, 2.2, 8]} />
        <meshStandardMaterial color="#41606d" roughness={0.82} metalness={0.16} />
      </mesh>
      <mesh position={[0, 2.78, 0]} castShadow>
        <cylinderGeometry args={[0.32, 0.32, 0.62, 8]} />
        <meshStandardMaterial color="#bff0fb" emissive="#7fd8e8" emissiveIntensity={2.8} roughness={0.24} transparent opacity={0.92} />
      </mesh>
      <mesh position={[0, 3.18, 0]} castShadow>
        <coneGeometry args={[0.42, 0.42, 8]} />
        <meshStandardMaterial color="#41606d" roughness={0.8} metalness={0.18} />
      </mesh>
      <mesh position={[0, 3.42, 0]} scale={[0.9, 0.4, 0.9]} castShadow>
        <coneGeometry args={[0.4, 0.4, 8]} />
        <meshStandardMaterial color="#eef4f9" roughness={1} />
      </mesh>
      <group ref={halo}>
        <Glow position={[0, 2.78, 0]} color="#7fd8e8" scale={3.4} opacity={0.5} />
      </group>
      <PooledLight position={[0, 2.78, 0]} color="#8fdcea" intensity={5} distance={9} />
    </group>
  );
}

/** Mooring post with a rope loop, standing out of the ice. */
function MooringPost({ rope = true }: { rope?: boolean }) {
  return (
    <group>
      <mesh position={[0, 0.4, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.16, 0.8, 8]} />
        <meshStandardMaterial color="#6b4c37" roughness={0.98} />
      </mesh>
      <mesh position={[0, 0.82, 0]} scale={[1.1, 0.4, 1.1]} castShadow>
        <sphereGeometry args={[0.15, 10, 7]} />
        <meshStandardMaterial color="#eef4f9" roughness={1} />
      </mesh>
      {rope ? (
        <mesh position={[0, 0.56, 0]} rotation={[0.35, 0.4, 0]} castShadow>
          <torusGeometry args={[0.19, 0.03, 5, 14]} />
          <meshStandardMaterial color="#cbbb97" roughness={1} />
        </mesh>
      ) : null}
    </group>
  );
}

export function MistlightHarbour({ segment }: { segment: VillageSegmentState }) {
  const at = segment.revealedAt;

  return (
    <group>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[6, 0.5, 3.6]} position={[0, -0.48, -17.6]} friction={0.8} />
        <CuboidCollider args={[1.1, 1.2, 1]} position={[-4.3, 1.2, -15.9]} />
        <CuboidCollider args={[0.6, 1.8, 0.6]} position={[4.9, 1.8, -19.4]} />
        {/* The jetty deck is a real surface: low enough to step onto. */}
        <CuboidCollider args={[1.9, 0.18, 0.7]} position={[3.1, 0.24, -18.7]} friction={0.9} />
        <CuboidCollider args={[0.7, 0.6, 0.9]} position={[-2.7, 0.6, -19.4]} />
      </RigidBody>

      <SnowPlatform
        centre={[0, -17.6]}
        size={[12, 7.2]}
        revealedAt={at}
        gaps={[[0, -14, 3.4]]}
        color="#e0e9f2"
      />

      {/* The frozen inlet itself, filling most of the harbour floor. */}
      <RisingPiece position={[-0.6, 0.04, -18.6]} delay={0.18} revealedAt={at} puff={4}>
        <IceSheet radius={3.5} squash={1.35} color="#8fd0e4" />
      </RisingPiece>

      <RisingPiece position={[-4.3, 0, -15.9]} delay={0.34} revealedAt={at} spin={0.4} puff={2.4}>
        <group rotation={[0, 0.32, 0]}><FishingHut /></group>
      </RisingPiece>

      <RisingPiece position={[-2.7, 0, -19.4]} delay={0.48} revealedAt={at} spin={-0.5} puff={2}>
        <group rotation={[0, 0.9, 0.1]}><FrozenBoat /></group>
      </RisingPiece>

      {/* Jetty: deck planks on piles, running out over the ice. */}
      <RisingPiece position={[3.1, 0, -18.7]} delay={0.58} revealedAt={at} puff={2.2}>
        <group>
          <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
            <boxGeometry args={[3.8, 0.14, 1.4]} />
            <meshStandardMaterial color="#8a6547" roughness={0.95} />
          </mesh>
          {Array.from({ length: 9 }, (_, index) => (
            <mesh key={index} position={[-1.7 + index * 0.42, 0.44, 0]} castShadow>
              <boxGeometry args={[0.34, 0.03, 1.36]} />
              <meshStandardMaterial color={index % 2 ? "#7d5738" : "#916744"} roughness={1} />
            </mesh>
          ))}
          {/* A shallow lip at the shore end, so it is a step up not a wall. */}
          <mesh position={[-2.1, 0.16, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.6, 0.16, 1.3]} />
            <meshStandardMaterial color="#7d5738" roughness={0.96} />
          </mesh>
          {([[-1.6, -0.6], [-1.6, 0.6], [1.6, -0.6], [1.6, 0.6]] as const).map(([x, z]) => (
            <mesh key={`${x}-${z}`} position={[x, 0.16, z]} castShadow>
              <cylinderGeometry args={[0.09, 0.11, 0.42, 7]} />
              <meshStandardMaterial color="#5f4433" roughness={0.98} />
            </mesh>
          ))}
          <group position={[1.9, 0.44, 0.6]}><MooringPost /></group>
        </group>
      </RisingPiece>

      <RisingPiece position={[4.9, 0, -19.4]} delay={0.7} revealedAt={at} puff={1.8}>
        <HarbourLamp />
      </RisingPiece>

      {/* Crab pots and crates on the shore side. */}
      {([[2.4, -15.5, 0.6], [3.2, -15.9, 0.46], [-5.0, -16.6, 0.52]] as const).map(([x, z, size], index) => (
        <RisingPiece key={`${x}-${z}`} position={[x, 0, z]} delay={0.78 + index * 0.08} revealedAt={at}>
          <group rotation={[0, index * 0.8, 0]}>
            <Crate size={size} color="#8b6a4a" />
            {index === 0 ? (
              <group position={[0.05, size, 0.04]}>
                <mesh position={[0, 0.22, 0]} scale={[1, 0.62, 1]} castShadow>
                  <sphereGeometry args={[0.34, 10, 7, 0, Math.PI * 2, 0, Math.PI / 2]} />
                  <meshStandardMaterial color="#a99a72" roughness={1} wireframe />
                </mesh>
              </group>
            ) : null}
          </group>
        </RisingPiece>
      ))}

      {([[-1.4, -16.4, true], [1.2, -20.2, false], [-4.6, -20.1, true]] as const).map(([x, z, rope], index) => (
        <RisingPiece key={`${x}-${z}`} position={[x, 0, z]} delay={0.86 + index * 0.07} revealedAt={at}>
          <MooringPost rope={rope} />
        </RisingPiece>
      ))}

      {[-1.8, 1.8].map((x, index) => (
        <RisingPiece key={x} position={[x, 0, -14.6]} delay={0.98 + index * 0.09} revealedAt={at}>
          <LanternPost color="#7fd8e8" height={1.6} />
        </RisingPiece>
      ))}
    </group>
  );
}
