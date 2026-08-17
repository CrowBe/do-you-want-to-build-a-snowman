import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, BackSide, Color, Object3D, type InstancedMesh } from "three";
import { VILLAGE_SEGMENTS } from "../world/village/segmentDefinitions";
import { InstancedProp, type PropInstance } from "./InstancedProp";
import { getFlakeTexture, getSkyGradientTexture } from "./proceduralTextures";
import { shapes, surfaces } from "./sharedSurfaces";

const flakeDummy = new Object3D();
const treeDummy = new Object3D();

function hash(seed: number) {
  return Math.abs((Math.sin(seed * 91.7) * 43758.5453) % 1);
}

/** Gradient dome. Unfogged and drawn behind everything else. */
function SkyDome() {
  const texture = useMemo(() => getSkyGradientTexture(), []);
  return (
    <mesh
      renderOrder={-1}
      geometry={shapes.sphere(74, 32, 20)}
      material={surfaces.basic({
        map: texture,
        side: BackSide,
        fog: false,
        depthWrite: false,
        toneMapped: false,
      })}
    />
  );
}

const RIDGE_RINGS = [
  { count: 22, distance: 40, height: 5.4, radius: 7.6, color: "#9dbdd0", snow: "#dceaf2", spread: 3.2 },
  { count: 20, distance: 52, height: 7.8, radius: 9.4, color: "#adc8d8", snow: "#e6f0f6", spread: 4.4 },
  { count: 16, distance: 63, height: 10.6, radius: 12, color: "#bcd3e0", snow: "#eef5f9", spread: 5.5 },
];

/**
 * Three rings of ridges at increasing distance. Each ring is flatter, paler and
 * more fog-bound than the one in front, which is what reads as depth — the old
 * single ring of tall cones sat too close and cut hard silhouettes into the sky.
 *
 * Fifty-eight ridges, each a cone and a snow cap: 116 meshes on the horizon that
 * never move, so they are two instanced meshes. Every cone is the same shape at a
 * different size, which is what makes a unit cone and a per-instance scale work.
 */
function DistantRidges() {
  const { rock, snow } = useMemo(() => {
    const rock: PropInstance[] = [];
    const snow: PropInstance[] = [];

    RIDGE_RINGS.forEach((ring, ringIndex) => {
      for (let index = 0; index < ring.count; index += 1) {
        const seed = ringIndex * 100 + index;
        const angle = (index / ring.count) * Math.PI * 2 + hash(seed) * 0.18;
        const distance = ring.distance + (hash(seed * 3.1) - 0.5) * ring.spread * 2;
        const height = ring.height * (0.72 + hash(seed * 5.7) * 0.62);
        const radius = ring.radius * (0.78 + hash(seed * 2.3) * 0.5);
        const turn = angle * 0.6 + hash(seed * 7.9);
        const x = Math.sin(angle) * distance;
        const z = Math.cos(angle) * distance;

        // The ridge used to sit in a group turned about its foot, with the cones
        // lifted inside it. A turn about Y leaves a straight-up offset where it
        // was, so folding the group's rotation into each instance is exact.
        rock.push({
          position: [x, -2.2 + height * 0.45, z],
          rotation: turn,
          scale: [radius, height * 0.9, radius * 0.6],
          color: ring.color,
        });
        snow.push({
          position: [x, -2.2 + height * 0.76, z],
          rotation: turn,
          scale: [radius * 0.66 * 1.01, height * 0.62 * 0.42, radius * 0.66 * 0.61],
          color: ring.snow,
        });
      }
    });

    return { rock, snow };
  }, []);

  return (
    <group>
      <InstancedProp
        geometry={shapes.cone(1, 1, 7)}
        material={surfaces.standard({ roughness: 1, flatShading: true })}
        instances={rock}
      />
      <InstancedProp
        geometry={shapes.cone(1, 1, 7)}
        material={surfaces.standard({ roughness: 1, flatShading: true })}
        instances={snow}
      />
    </group>
  );
}

/**
 * Dense pine border framing the play area, as in both reference frames. Two
 * instanced meshes (foliage and snow cap) keep 150+ trees to a handful of draw
 * calls.
 */
function DistantTreeline() {
  const foliage = useRef<InstancedMesh>(null);
  const skirts = useRef<InstancedMesh>(null);
  const caps = useRef<InstancedMesh>(null);
  const trees = useMemo(() => {
    const items: { position: [number, number, number]; scale: number; rotation: number; tint: Color }[] = [];
    const tints = ["#2c6152", "#255547", "#33705d", "#20493e", "#3a7a64"].map((color) => new Color(color));
    // Every place that can rise stands inside this ring, so the ring is cut
    // around all of them from the start — a segment cannot push trees aside
    // once they have been baked into an instanced mesh.
    const clearings = Object.values(VILLAGE_SEGMENTS).map((segment) => segment.clearing);

    for (let index = 0; index < 168; index += 1) {
      const angle = (index / 168) * Math.PI * 2 + hash(index * 1.7) * 0.22;
      const band = index % 3;
      const distance = 17.6 + band * 3.4 + hash(index * 4.1) * 4.4;
      const x = Math.sin(angle) * distance;
      const z = Math.cos(angle) * distance;
      if (clearings.some((clearing) => Math.hypot(x - clearing.x, z - clearing.z) < clearing.radius)) continue;
      items.push({
        position: [x, 0, z],
        scale: 1.15 + hash(index * 2.9) * 1.2,
        rotation: hash(index * 6.3) * Math.PI * 2,
        tint: tints[index % tints.length],
      });
    }
    return items;
  }, []);

  useLayoutEffect(() => {
    if (!foliage.current || !skirts.current || !caps.current) return;
    trees.forEach((tree, index) => {
      // Upper tier.
      treeDummy.position.set(tree.position[0], tree.scale * 1.28, tree.position[2]);
      treeDummy.rotation.set(0, tree.rotation, 0);
      treeDummy.scale.set(tree.scale * 0.54, tree.scale * 1.5, tree.scale * 0.54);
      treeDummy.updateMatrix();
      foliage.current?.setMatrixAt(index, treeDummy.matrix);
      foliage.current?.setColorAt(index, tree.tint);

      // Wider lower tier: the step between the two is what gives the ring a
      // pine silhouette instead of a row of plain cones.
      treeDummy.position.set(tree.position[0], tree.scale * 0.62, tree.position[2]);
      treeDummy.rotation.set(0, tree.rotation + 0.5, 0);
      treeDummy.scale.set(tree.scale * 0.78, tree.scale * 1.3, tree.scale * 0.78);
      treeDummy.updateMatrix();
      skirts.current?.setMatrixAt(index, treeDummy.matrix);
      skirts.current?.setColorAt(index, tree.tint);

      treeDummy.position.set(tree.position[0], tree.scale * 1.66, tree.position[2]);
      treeDummy.rotation.set(0, tree.rotation, 0);
      treeDummy.scale.set(tree.scale * 0.28, tree.scale * 0.78, tree.scale * 0.28);
      treeDummy.updateMatrix();
      caps.current?.setMatrixAt(index, treeDummy.matrix);
    });
    [foliage.current, skirts.current, caps.current].forEach((mesh) => {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    });
  }, [trees]);

  // Each tier keeps its own tinted material: the instance colours above are
  // multiplied into it, so swapping any of these for white would change the
  // colour of the whole ring.
  return (
    <group>
      {/* Deliberately not shadow casters: the border ring sits outside the sun's
          shadow frustum, and widening it for them would blur the village. */}
      <instancedMesh
        ref={skirts}
        args={[shapes.cone(1, 1, 8), surfaces.standard({ color: "#d9e2e8", roughness: 1, flatShading: true }), trees.length]}
        receiveShadow
      />
      <instancedMesh
        ref={foliage}
        args={[shapes.cone(1, 1, 7), surfaces.standard({ color: "#eef4f9", roughness: 1, flatShading: true }), trees.length]}
        receiveShadow
      />
      <instancedMesh
        ref={caps}
        args={[shapes.cone(1, 1, 7), surfaces.standard({ color: "#e5ecf3", roughness: 1, flatShading: true }), trees.length]}
      />
    </group>
  );
}

/**
 * Falling snow, as soft additive sprites rather than lit solids so the flakes
 * glint instead of reading as grey specks against the bright snow.
 */
function Snowfall() {
  const near = useRef<InstancedMesh>(null);
  const texture = useMemo(() => getFlakeTexture(), []);
  const flakes = useMemo(
    () => Array.from({ length: 220 }, (_, index) => ({
      x: hash(index * 1.3) * 38 - 19,
      y: hash(index * 2.7) * 13,
      z: hash(index * 3.9) * 38 - 19,
      size: 0.028 + hash(index * 5.1) * 0.055,
      speed: 0.32 + hash(index * 4.3) * 0.5,
      drift: 0.18 + hash(index * 6.7) * 0.4,
      phase: hash(index * 8.1) * Math.PI * 2,
    })),
    [],
  );

  useFrame(({ clock, camera }) => {
    if (!near.current) return;
    const time = clock.elapsedTime;
    flakes.forEach((flake, index) => {
      flakeDummy.position.set(
        flake.x + Math.sin(time * flake.drift + flake.phase) * 0.5,
        0.4 + ((flake.y - time * flake.speed) % 13 + 13) % 13,
        flake.z + Math.cos(time * 0.21 + flake.phase) * 0.32,
      );
      // Billboard so the round sprite never shears into an ellipse.
      flakeDummy.quaternion.copy(camera.quaternion);
      flakeDummy.scale.setScalar(flake.size);
      flakeDummy.updateMatrix();
      near.current?.setMatrixAt(index, flakeDummy.matrix);
    });
    near.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={near}
      args={[
        shapes.plane(1, 1),
        surfaces.basic({
          map: texture,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
          blending: AdditiveBlending,
          fog: false,
          toneMapped: false,
        }),
        flakes.length,
      ]}
      frustumCulled={false}
      renderOrder={10}
    />
  );
}

export function Atmosphere() {
  return (
    <group>
      <SkyDome />
      <DistantRidges />
      <DistantTreeline />
      <Snowfall />
    </group>
  );
}
