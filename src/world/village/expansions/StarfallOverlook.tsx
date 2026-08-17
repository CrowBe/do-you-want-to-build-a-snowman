import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { AdditiveBlending, DoubleSide, type Group, type Mesh, type MeshBasicMaterial } from "three";
import type { VillageSegmentState } from "../../../game/types";
import { InstancedProp, type PropInstance } from "../../../rendering/InstancedProp";
import { PooledLight } from "../../../rendering/PointLightPool";
import { shapes, surfaces } from "../../../rendering/sharedSurfaces";
import {
  Brazier,
  Bunting,
  Glow,
  RisingPiece,
  SnowBench,
  SnowPlatform,
} from "../segmentKit";

/**
 * The overlook: the only place that is not reached from the village square. It
 * hangs off the back of the glade, so it exists to be the reward for having
 * opened somewhere else first — the village folding outward in layers rather
 * than spraying out from one hub.
 */

const STAR_COLORS = ["#a8d8ff", "#dff0ff", "#c3b7ff", "#ffe9a8"] as const;

/** Curtains of northern light, drifting above the ridge. */
function Aurora() {
  const group = useRef<Group>(null);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    group.current?.children.forEach((ribbon, index) => {
      ribbon.position.y = 9 + Math.sin(time * 0.18 + index * 1.3) * 0.8;
      ribbon.rotation.z = Math.sin(time * 0.12 + index) * 0.12;
      ribbon.scale.x = 1 + Math.sin(time * 0.21 + index * 2.1) * 0.12;
      const material = (ribbon as Mesh).material as MeshBasicMaterial;
      material.opacity = 0.16 + Math.sin(time * 0.33 + index * 1.9) * 0.09;
    });
  });

  return (
    <group ref={group} position={[0, 0, 27]}>
      {/* Each ribbon breathes on its own phase, so these materials must stay
          private — written as JSX rather than taken from `surfaces`. */}
      {[0, 1, 2].map((index) => (
        <mesh
          key={index}
          position={[(index - 1) * 3.4, 9, -index * 2.2]}
          rotation={[0.24, (index - 1) * 0.28, 0]}
          geometry={shapes.plane(7.5 - index * 1.1, 7 + index * 1.4, 1, 1)}
        >
          <meshBasicMaterial
            color={index === 1 ? "#7ef0c8" : "#8fb8ff"}
            transparent
            opacity={0.18}
            depthWrite={false}
            side={DoubleSide}
            blending={AdditiveBlending}
            fog={false}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Brass telescope on a tripod, aimed at the ridge sky. */
function Telescope() {
  const barrel = useRef<Group>(null);

  useFrame(({ clock }) => {
    // Somebody keeps nudging it a little further along the sky.
    if (barrel.current) barrel.current.rotation.y = Math.sin(clock.elapsedTime * 0.12) * 0.5;
  });

  const legs = useMemo<PropInstance[]>(
    () => [0, 1, 2].map((index) => {
      const angle = (index / 3) * Math.PI * 2;
      return {
        position: [Math.cos(angle) * 0.3, 0.5, Math.sin(angle) * 0.3] as [number, number, number],
        rotation: [0, -angle, 0.28] as [number, number, number],
      };
    }),
    [],
  );

  return (
    <group>
      <InstancedProp
        geometry={shapes.cylinder(0.035, 0.045, 1.1, 6)}
        material={surfaces.standard({ color: "#6b5236", roughness: 0.9 })}
        instances={legs}
        castShadow
      />
      <mesh
        position={[0, 1.02, 0]}
        castShadow
        geometry={shapes.sphere(0.14, 12, 8)}
        material={surfaces.standard({ color: "#7d6a4a", metalness: 0.5, roughness: 0.42 })}
      />
      <group ref={barrel} position={[0, 1.08, 0]}>
        <group rotation={[-0.72, 0, 0]}>
          <mesh
            castShadow
            geometry={shapes.cylinder(0.13, 0.17, 1.35, 14)}
            material={surfaces.standard({ color: "#c99a4e", metalness: 0.62, roughness: 0.3 })}
          />
          <mesh
            position={[0, 0.76, 0]}
            castShadow
            geometry={shapes.cylinder(0.09, 0.12, 0.3, 12)}
            material={surfaces.standard({ color: "#8f6f38", metalness: 0.6, roughness: 0.34 })}
          />
          {[-0.42, 0.3].map((y) => (
            <mesh
              key={y}
              position={[0, y, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              castShadow
              geometry={shapes.torus(0.16, 0.022, 6, 16)}
              material={surfaces.standard({ color: "#e0c07a", metalness: 0.66, roughness: 0.28 })}
            />
          ))}
          <mesh
            position={[0, -0.74, 0]}
            geometry={shapes.cylinder(0.15, 0.15, 0.03, 14)}
            material={surfaces.standard({
              color: "#1c3550",
              emissive: "#5aa8e8",
              emissiveIntensity: 0.8,
              roughness: 0.2,
            })}
          />
        </group>
      </group>
      <Glow position={[0, 1.5, 0]} color="#a8d8ff" scale={1.2} opacity={0.28} />
    </group>
  );
}

/** Standing stone with a rune cut into it, glowing faintly. */
function StandingStone({ height = 2.2, rune = "#a8d8ff" }: { height?: number; rune?: string }) {
  return (
    <group>
      <mesh
        position={[0, height / 2, 0]}
        rotation={[0.05, 0.4, 0.04]}
        castShadow
        receiveShadow
        geometry={shapes.cylinder(0.34, 0.48, height, 6)}
        material={surfaces.standard({ color: "#7f8894", roughness: 1, flatShading: true })}
      />
      <mesh
        position={[0, height + 0.02, 0]}
        scale={[0.42, 0.16, 0.42]}
        castShadow
        geometry={shapes.sphere(1, 10, 7)}
        material={surfaces.standard({ color: "#eef4f9", roughness: 1 })}
      />
      <mesh
        position={[0, height * 0.58, 0.36]}
        rotation={[0, 0.1, 0]}
        geometry={shapes.plane(0.26, 0.46)}
        material={surfaces.basic({ color: rune, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false })}
      />
      <Glow position={[0, height * 0.58, 0.44]} color={rune} scale={1} opacity={0.4} />
    </group>
  );
}

/** A paper star on a pole, the overlook's signature light. */
function StarLampPost({ color = "#a8d8ff" }: { color?: string }) {
  const star = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (star.current) star.current.rotation.y = clock.elapsedTime * 0.35;
  });

  const paper = surfaces.standard({
    color,
    emissive: color,
    emissiveIntensity: 2.4,
    roughness: 0.35,
    flatShading: true,
  });

  return (
    <group>
      <mesh
        position={[0, 1.1, 0]}
        castShadow
        geometry={shapes.cylinder(0.04, 0.06, 2.2, 7)}
        material={surfaces.standard({ color: "#5b6774", roughness: 0.86, metalness: 0.14 })}
      />
      <group ref={star} position={[0, 2.42, 0]}>
        {[0, 1].map((index) => (
          <mesh
            key={index}
            rotation={[0, 0, index * Math.PI / 2]}
            castShadow
            geometry={shapes.octahedron(0.32, 0)}
            material={paper}
          />
        ))}
      </group>
      <Glow position={[0, 2.42, 0]} color={color} scale={2} opacity={0.55} />
      <PooledLight position={[0, 2.42, 0]} color={color} intensity={2.8} distance={7} />
    </group>
  );
}

/** A sled left tipped against the rail at the top of the run. */
function Sled() {
  return (
    <group rotation={[0, 0, -0.5]}>
      <mesh
        position={[0, 0.24, 0]}
        castShadow
        receiveShadow
        geometry={shapes.box(0.62, 0.07, 1.2)}
        material={surfaces.standard({ color: "#a4643c", roughness: 0.92 })}
      />
      {[-0.24, 0.24].map((x) => (
        <mesh
          key={x}
          position={[x, 0.13, 0]}
          castShadow
          geometry={shapes.box(0.07, 0.16, 1.24)}
          material={surfaces.standard({ color: "#d1462f", roughness: 0.86 })}
        />
      ))}
      <mesh
        position={[0, 0.42, -0.5]}
        rotation={[0.5, 0, 0]}
        castShadow
        geometry={shapes.cylinder(0.03, 0.03, 0.6, 6)}
        material={surfaces.standard({ color: "#cbbb97", roughness: 1 })}
      />
    </group>
  );
}

/** The viewing deck along the far edge, with a rail to lean on. */
function ViewingDeck() {
  const planks = useMemo<PropInstance[]>(
    () => Array.from({ length: 10 }, (_, index) => ({
      position: [-2.16 + index * 0.48, 0.37, 0],
      color: index % 2 ? "#7d5738" : "#916744",
    })),
    [],
  );
  const posts = useMemo<PropInstance[]>(
    () => [-2.2, 0, 2.2].map((x) => ({ position: [x, 0.72, 1.1] as [number, number, number] })),
    [],
  );

  return (
    <group>
      <mesh
        position={[0, 0.18, 0]}
        castShadow
        receiveShadow
        geometry={shapes.box(4.8, 0.36, 2.4)}
        material={surfaces.standard({ color: "#8a6547", roughness: 0.95 })}
      />
      <InstancedProp
        geometry={shapes.box(0.4, 0.03, 2.3)}
        material={surfaces.standard({ roughness: 1 })}
        instances={planks}
        castShadow
      />
      <mesh
        position={[0, 0.09, -1.32]}
        castShadow
        receiveShadow
        geometry={shapes.box(4.6, 0.18, 0.44)}
        material={surfaces.standard({ color: "#7d5738", roughness: 0.96 })}
      />
      <InstancedProp
        geometry={shapes.box(0.12, 0.72, 0.12)}
        material={surfaces.standard({ color: "#6f5138", roughness: 0.97 })}
        instances={posts}
        castShadow
      />
      <mesh
        position={[0, 1.04, 1.1]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow
        geometry={shapes.cylinder(0.055, 0.055, 4.7, 7)}
        material={surfaces.standard({ color: "#8f6a4b", roughness: 0.97 })}
      />
      <mesh
        position={[0, 1.1, 1.1]}
        rotation={[0, 0, Math.PI / 2]}
        scale={[0.6, 1, 1.2]}
        geometry={shapes.cylinder(0.055, 0.055, 4.6, 6)}
        material={surfaces.standard({ color: "#eef4f9", roughness: 1 })}
      />
      <group position={[1.7, 0.36, 0.5]}><Sled /></group>
    </group>
  );
}

export function StarfallOverlook({ segment }: { segment: VillageSegmentState }) {
  const at = segment.revealedAt;
  const stones: [number, number, number][] = [
    [-3.6, 24.2, 2.3], [-4.2, 27.4, 1.9], [3.9, 23.6, 2.1], [4.3, 27.8, 1.7],
  ];

  return (
    <group>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[5.5, 0.5, 4.1]} position={[0, -0.48, 25.3]} friction={0.8} />
        {stones.map(([x, z]) => (
          <CuboidCollider key={`${x}-${z}`} args={[0.42, 1.2, 0.42]} position={[x, 1.2, z]} />
        ))}
        {/* The viewing deck is a low step, not a wall. */}
        <CuboidCollider args={[2.4, 0.16, 1.2]} position={[0, 0.2, 28.2]} friction={0.9} />
        <CuboidCollider args={[2.6, 0.6, 0.16]} position={[0, 0.7, 29.3]} />
      </RigidBody>

      <SnowPlatform
        centre={[0, 25.3]}
        size={[11, 8.2]}
        revealedAt={at}
        gaps={[[0, 21.2, 3]]}
        color="#e2e8f4"
      />

      <RisingPiece position={[0, 0.03, 25]} delay={0.14} revealedAt={at}>
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
          geometry={shapes.circle(3.2, 30)}
          material={surfaces.standard({ color: "#d5d5d0", roughness: 1 })}
        />
      </RisingPiece>

      <RisingPiece position={[0, 0, 28.2]} delay={0.3} revealedAt={at} puff={3}>
        <ViewingDeck />
      </RisingPiece>

      <RisingPiece position={[1.9, 0, 26.3]} delay={0.46} revealedAt={at} spin={0.5} puff={1.6}>
        <Telescope />
      </RisingPiece>

      {stones.map(([x, z, height], index) => (
        <RisingPiece key={`${x}-${z}`} position={[x, 0, z]} delay={0.54 + index * 0.11} revealedAt={at} spin={0.8} puff={2}>
          <StandingStone height={height} rune={STAR_COLORS[index % STAR_COLORS.length]} />
        </RisingPiece>
      ))}

      <RisingPiece position={[-2.2, 0, 24.6]} delay={0.94} revealedAt={at} puff={1.2}>
        <Brazier color="#ffb45a" />
      </RisingPiece>
      <RisingPiece position={[-2.9, 0, 26.2]} delay={1} revealedAt={at}>
        <group rotation={[0, -0.7, 0]}><SnowBench length={1.5} /></group>
      </RisingPiece>

      {([[-4.4, 22.2], [4.4, 22.3], [-4.6, 29]] as const).map(([x, z], index) => (
        <RisingPiece key={`${x}-${z}`} position={[x, 0, z]} delay={1.04 + index * 0.08} revealedAt={at}>
          <StarLampPost color={STAR_COLORS[index % STAR_COLORS.length]} />
        </RisingPiece>
      ))}

      <RisingPiece position={[0, 0, 25.3]} delay={1.2} revealedAt={at}>
        <group>
          <Bunting from={[-4.4, 2.6, -3.1]} to={[4.4, 2.6, -3]} colors={STAR_COLORS} count={13} sag={0.7} />
        </group>
      </RisingPiece>

      <Aurora />
    </group>
  );
}
