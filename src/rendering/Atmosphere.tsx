import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  BackSide,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Object3D,
  type InstancedMesh,
} from "three";
import { VILLAGE_SEGMENTS } from "../world/village/segmentDefinitions";
import { shapes, surfaces } from "../engine";
import { getFlakeTexture, getSkyGradientTexture } from "./proceduralTextures";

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

/**
 * The mountains, as a storybook backdrop: three rings of cut-out ridgeline at
 * increasing distance, each lower-contrast and paler than the one in front.
 *
 * They are unlit on purpose. A lit cone at sixty metres shades into a fan of
 * bands and reads as a party hat; a painted silhouette reads as a mountain. The
 * snow is in the vertex colours, laid on wherever the profile climbs high, so a
 * ring is one mesh and the whole horizon is three.
 */
const BACKDROP_RINGS = [
  // The haze is painted in rather than left to the fog: fogged, all three
  // rings came out the colour of the sky and the horizon went blank.
  { radius: 46, base: 4, peaks: 15, rock: "#6c8ca8", snow: "#e2edf5", seed: 1 },
  { radius: 58, base: 8, peaks: 21, rock: "#93afc5", snow: "#e9f1f7", seed: 7 },
  { radius: 72, base: 12, peaks: 27, rock: "#afc4d4", snow: "#eef4f8", seed: 13 },
] as const;

/** Smooth 1D value noise on a loop, so a ring closes without a seam. */
function ridgeProfile(u: number, seed: number) {
  let height = 0;
  let amplitude = 1;
  let total = 0;
  for (let octave = 0; octave < 4; octave += 1) {
    const frequency = 9 * 2 ** octave;
    const x = u * frequency;
    const i = Math.floor(x);
    const f = x - i;
    const a = hash(seed * 31 + octave * 7 + (i % frequency));
    const b = hash(seed * 31 + octave * 7 + ((i + 1) % frequency));
    const t = f * f * (3 - 2 * f);
    // Ridged: folding the noise about its middle turns round hills into
    // summits with a crease along the top.
    height += (1 - Math.abs(2 * (a + (b - a) * t) - 1)) * amplitude;
    total += amplitude;
    amplitude *= 0.48;
  }
  return height / total;
}

function buildBackdrop() {
  const segments = 360;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const rock = new Color();
  const snow = new Color();
  const mixed = new Color();

  BACKDROP_RINGS.forEach((ring) => {
    rock.set(ring.rock);
    snow.set(ring.snow);
    const first = positions.length / 3;
    for (let index = 0; index <= segments; index += 1) {
      const u = index / segments;
      const angle = u * Math.PI * 2;
      // Peaky rather than rolling: squaring the profile sharpens summits and
      // widens the saddles between them.
      const shape = ridgeProfile(u, ring.seed) ** 2.4;
      const top = ring.base * 0.4 + shape * ring.peaks;
      const x = Math.sin(angle) * ring.radius;
      const z = Math.cos(angle) * ring.radius;
      // Four vertices per column: the foot, the snowline twice (once in rock,
      // once in snow) and the summit. Doubling the snowline gives the cap a
      // painted edge instead of a fade, and jittering it makes the edge ragged
      // the way snow lies in gullies. Taller peaks carry deeper caps.
      const lift = top - ring.base * 0.4;
      const ragged = 0.6 * Math.sin(u * 211 + ring.seed) + 0.4 * Math.sin(u * 517 + ring.seed * 3);
      const snowline = top - Math.max(0.3, lift * (0.18 + 0.16 * shape) + ragged);
      positions.push(x, -3, z, x, snowline, z, x, snowline, z, x, top, z);
      colors.push(rock.r, rock.g, rock.b);
      mixed.copy(rock).lerp(snow, 0.18);
      colors.push(mixed.r, mixed.g, mixed.b);
      mixed.copy(rock).lerp(snow, 0.82);
      colors.push(mixed.r, mixed.g, mixed.b);
      colors.push(snow.r, snow.g, snow.b);
      if (index < segments) {
        const a = first + index * 4;
        indices.push(a, a + 4, a + 1, a + 1, a + 4, a + 5, a + 2, a + 6, a + 3, a + 3, a + 6, a + 7);
      }
    }
  });

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

function DistantRidges() {
  // One-off geometry, built once: nothing else will ever ask for this shape, so
  // there is nothing for `shapes` to share.
  const geometry = useMemo(() => buildBackdrop(), []);
  return (
    <mesh
      geometry={geometry}
      material={surfaces.basic({ vertexColors: true, side: DoubleSide, fog: false })}
      frustumCulled={false}
    />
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
    // The flakes live in a 38 m box that wraps around the camera, so the snow
    // falls wherever she has walked to rather than only over the square.
    const cx = camera.position.x;
    const cz = camera.position.z;
    const wrap = (value: number, centre: number) => centre + ((((value - centre + 19) % 38) + 38) % 38) - 19;
    flakes.forEach((flake, index) => {
      flakeDummy.position.set(
        wrap(flake.x + Math.sin(time * flake.drift + flake.phase) * 0.5, cx),
        0.4 + ((flake.y - time * flake.speed) % 13 + 13) % 13,
        wrap(flake.z + Math.cos(time * 0.21 + flake.phase) * 0.32, cz),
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
