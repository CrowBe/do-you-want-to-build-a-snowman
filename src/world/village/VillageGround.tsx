import { useLayoutEffect, useMemo, useRef } from "react";
import { Color, Object3D, type BufferGeometry, type InstancedMesh } from "three";
import { WORLD_HALF_SIZE } from "../../game/constants";
import { InstancedProp, type PropInstance } from "../../rendering/InstancedProp";
import { getSnowGroundTexture } from "../../rendering/proceduralTextures";
import { shapes, surfaces } from "../../rendering/sharedSurfaces";

const dummy = new Object3D();
const stoneColors = ["#b4b0a5", "#c6bda9", "#a7b0ac", "#cdc3ac", "#9fa39d"].map((color) => new Color(color));
const driftColors = ["#e9f0f7", "#edf3f9", "#e3ecf5", "#eff4f8"].map((color) => new Color(color));

type GroundInstance = {
  position: [number, number, number];
  rotation: number;
  scale: [number, number, number];
};

function noise(seed: number) {
  return (Math.sin(seed * 127.1) * 43758.5453) % 1;
}

const GROUND_PLANE_Y = -0.02;

/**
 * Displacement of the floor plane, in the plane's own coordinates. The plane is
 * laid down by a -90° turn about X, so its local `y` runs along world `-z`.
 */
function groundLift(x: number, planeY: number) {
  // Keep the rim flat so it meets the surrounding snowfield cleanly.
  const edge = Math.min(1, (WORLD_HALF_SIZE - Math.max(Math.abs(x), Math.abs(planeY))) / 3);
  const lift = Math.sin(x * 0.42) * Math.cos(planeY * 0.37) * 0.09 + Math.sin(x * 0.93 + planeY * 0.71) * 0.035;
  return lift * Math.max(0, edge);
}

/**
 * Height of the play-area floor at a world position, so anything placed on the
 * snow rests on the real surface instead of hovering over the dips.
 */
export function villageGroundHeight(x: number, z: number) {
  return GROUND_PLANE_Y + groundLift(x, -z);
}

/**
 * Flagstones sit low and partly buried so they read as a path pressed into the
 * snow rather than pebbles scattered on top of it.
 */
function makePathStones() {
  const stones: GroundInstance[] = [];
  const addStone = (x: number, z: number, index: number, size = 1) => {
    const jitter = noise(index * 3.7);
    stones.push({
      position: [x + jitter * 0.09, 0.014 + (index % 3) * 0.003, z - jitter * 0.07],
      rotation: ((index * 37) % 17) * 0.11,
      scale: [
        (0.2 + (index % 4) * 0.024) * size,
        0.022 + (index % 2) * 0.004,
        (0.16 + (index % 3) * 0.02) * size,
      ],
    });
  };

  for (let index = 0; index < 24; index += 1) {
    const z = -10 + index * 0.92;
    const wave = Math.sin(index * 0.8) * 0.12;
    [-0.5, 0.42].forEach((offset, lane) => addStone(offset + wave, z + lane * 0.4, index * 3 + lane));
  }
  for (let index = 0; index < 22; index += 1) {
    const x = -9.8 + index * 0.94;
    const wave = Math.sin(index * 0.74) * 0.12;
    [-0.38, 0.4].forEach((offset, lane) => addStone(x + lane * 0.42, -2.2 + offset + wave, 100 + index * 2 + lane));
  }
  for (let index = 0; index < 30; index += 1) {
    const angle = (index / 30) * Math.PI * 2;
    addStone(Math.cos(angle) * 3.3, 1 + Math.sin(angle) * 3.3, 200 + index, 1.15);
  }
  return stones;
}

function PathStones({ stones }: { stones: GroundInstance[] }) {
  const mesh = useRef<InstancedMesh>(null);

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

  // Not a shadow caster: these are pressed flat into the snow, so the shadow
  // pass spent 76 stones a frame on something a millimetre proud of it.
  return (
    <instancedMesh
      ref={mesh}
      args={[shapes.dodecahedron(1, 0), surfaces.standard({ color: "#eef4f9", roughness: 1 }), stones.length]}
      receiveShadow
    />
  );
}

/**
 * Drifts do the heavy lifting for silhouette: a boundary bank around the play
 * area, plus scattered inner mounds that break up the flat plane.
 *
 * Exported because they are the one piece of scenery big enough to swallow a
 * treasure whole, so `restSpots` is checked against them.
 */
export function createSnowDrifts() {
  const items: GroundInstance[] = [];

  // Perimeter bank, doubled up and offset so the ridge line is uneven.
  for (let index = 0; index < 74; index += 1) {
    const angle = (index / 74) * Math.PI * 2 + noise(index * 1.9) * 0.12;
    const radius = 9.9 + (index % 9) * 0.72 + noise(index * 5.1) * 0.9;
    items.push({
      position: [Math.cos(angle) * radius, -0.22, Math.sin(angle) * radius],
      rotation: angle + Math.PI / 2 + noise(index * 2.3) * 0.4,
      scale: [
        1.1 + (index % 6) * 0.32,
        0.46 + (index % 5) * 0.13,
        0.6 + (index % 4) * 0.24,
      ],
    });
  }

  // Inner mounds, kept clear of the plaza and the main crossroads.
  for (let index = 0; index < 38; index += 1) {
    const angle = noise(index * 7.3) * Math.PI * 2 + index * 0.83;
    const radius = 3.6 + Math.abs(noise(index * 3.1)) * 6.2;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const onPath = Math.abs(x) < 1.5 || Math.abs(z + 2.2) < 1.4 || Math.hypot(x, z - 1) < 4;
    if (onPath) continue;
    items.push({
      position: [x, -0.26, z],
      rotation: angle * 1.7,
      scale: [
        0.44 + Math.abs(noise(index * 4.7)) * 0.9,
        0.34 + Math.abs(noise(index * 2.9)) * 0.28,
        0.32 + Math.abs(noise(index * 6.1)) * 0.58,
      ],
    });
  }
  return items;
}

function SnowDrifts() {
  const mesh = useRef<InstancedMesh>(null);
  const drifts = useMemo(createSnowDrifts, []);

  useLayoutEffect(() => {
    if (!mesh.current) return;
    drifts.forEach((drift, index) => {
      dummy.position.set(...drift.position);
      dummy.rotation.set(0, drift.rotation, 0);
      dummy.scale.set(...drift.scale);
      dummy.updateMatrix();
      mesh.current?.setMatrixAt(index, dummy.matrix);
      mesh.current?.setColorAt(index, driftColors[index % driftColors.length]);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  }, [drifts]);

  return (
    <instancedMesh
      ref={mesh}
      args={[shapes.sphere(1, 16, 10), surfaces.standard({ color: "#eef4f9", roughness: 0.98 }), drifts.length]}
      castShadow
      receiveShadow
    />
  );
}

/** Footprints trailing away from the player's start, pressed into the snow. */
function Footprints() {
  const mesh = useRef<InstancedMesh>(null);
  const prints = useMemo(
    () => [
      ...Array.from({ length: 22 }, (_, index) => ({
        position: [((index % 2) * 2 - 1) * 0.15 + Math.sin(index * 0.8) * 0.05, 0.016, -7.6 + index * 0.44] as [number, number, number],
        rotation: ((index % 2) * 2 - 1) * 0.12,
      })),
      ...Array.from({ length: 16 }, (_, index) => ({
        position: [-1.8 - index * 0.36, 0.016, -2 + Math.sin(index * 0.7) * 0.28 + index * 0.09] as [number, number, number],
        rotation: 1.15 + ((index % 2) * 2 - 1) * 0.14,
      })),
    ],
    [],
  );

  useLayoutEffect(() => {
    if (!mesh.current) return;
    prints.forEach((print, index) => {
      dummy.position.set(...print.position);
      dummy.rotation.set(0, print.rotation, 0);
      dummy.scale.set(0.1, 0.014, 0.185);
      dummy.updateMatrix();
      mesh.current?.setMatrixAt(index, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  }, [prints]);

  return (
    <instancedMesh
      ref={mesh}
      args={[
        shapes.sphere(1, 9, 6),
        surfaces.standard({ color: "#8fb4cc", transparent: true, opacity: 0.34, roughness: 1, depthWrite: false }),
        prints.length,
      ]}
      receiveShadow
    />
  );
}

/** Dry grass poking through the snow, straight from the daylight reference. */
function SnowGrass() {
  const mesh = useRef<InstancedMesh>(null);
  const blades = useMemo(() => {
    const items: GroundInstance[] = [];
    for (let index = 0; index < 120; index += 1) {
      const angle = noise(index * 9.7) * Math.PI * 2 + index * 1.31;
      const radius = 4.4 + Math.abs(noise(index * 2.13)) * 7.4;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      if (Math.abs(x) < 1.6 || Math.abs(z + 2.2) < 1.5 || Math.hypot(x, z - 1) < 4.1) continue;
      items.push({
        position: [x, 0.1 + Math.abs(noise(index * 5.5)) * 0.05, z],
        rotation: noise(index * 1.7) * Math.PI,
        scale: [0.016, 0.16 + Math.abs(noise(index * 3.3)) * 0.16, 0.016],
      });
    }
    return items;
  }, []);

  useLayoutEffect(() => {
    if (!mesh.current) return;
    blades.forEach((blade, index) => {
      dummy.position.set(...blade.position);
      dummy.rotation.set((noise(index * 4.1) || 0.1) * 0.3, blade.rotation, (noise(index * 8.3) || 0.1) * 0.35);
      dummy.scale.set(...blade.scale);
      dummy.updateMatrix();
      mesh.current?.setMatrixAt(index, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  }, [blades]);

  // 120 blades at 16mm across cast nothing the shadow map can resolve.
  return (
    <instancedMesh
      ref={mesh}
      args={[shapes.cone(1, 2, 4), surfaces.standard({ color: "#b6a173", roughness: 1 }), blades.length]}
    />
  );
}

/**
 * The play-area floor. Gentle vertex displacement stops the snow reading as a
 * mirror-flat plane under the low sun.
 */
function DetailGround() {
  const texture = useMemo(() => getSnowGroundTexture(), []);
  const geometryRef = useRef<BufferGeometry>(null);

  useLayoutEffect(() => {
    const geometry = geometryRef.current;
    if (!geometry) return;
    const position = geometry.attributes.position;
    for (let index = 0; index < position.count; index += 1) {
      position.setZ(index, groundLift(position.getX(index), position.getY(index)));
    }
    position.needsUpdate = true;
    geometry.computeVertexNormals();
  }, []);

  // The plane geometry stays this mesh's own: the effect above rewrites its
  // vertices, so it can never come from the shared cache.
  return (
    <mesh
      position={[0, GROUND_PLANE_Y, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      receiveShadow
      material={surfaces.standard({ map: texture, color: "#eef4f9", roughness: 0.92, metalness: 0 })}
    >
      <planeGeometry ref={geometryRef} args={[WORLD_HALF_SIZE * 2, WORLD_HALF_SIZE * 2, 96, 96]} />
    </mesh>
  );
}

/**
 * Snowfield reaching past the play area to the horizon, so the village sits in
 * a landscape instead of ending at a visible plane edge.
 *
 * Seventy mounds that never move: one instanced mesh, not seventy.
 */
function OuterSnowfield() {
  const mounds = useMemo<PropInstance[]>(
    () => Array.from({ length: 70 }, (_, index) => {
      const angle = (index / 70) * Math.PI * 2 + noise(index * 4.3) * 0.5;
      const radius = 24 + Math.abs(noise(index * 1.7)) * 20;
      return {
        position: [Math.cos(angle) * radius, -0.5 - Math.abs(noise(index * 3.9)) * 0.6, Math.sin(angle) * radius],
        scale: [
          3 + Math.abs(noise(index * 2.1)) * 7,
          0.55 + Math.abs(noise(index * 6.7)) * 1.1,
          2.4 + Math.abs(noise(index * 5.3)) * 5.5,
        ],
        rotation: angle + noise(index * 7.1),
        color: index % 3 ? "#e5ecf3" : "#dee6ef",
      };
    }),
    [],
  );

  return (
    <group>
      <mesh
        position={[0, -0.06, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
        geometry={shapes.circle(68, 64)}
        material={surfaces.standard({ color: "#e0e8f0", roughness: 0.97 })}
      />
      <InstancedProp
        geometry={shapes.sphere(1, 14, 9)}
        material={surfaces.standard({ roughness: 0.98 })}
        instances={mounds}
        receiveShadow
      />
    </group>
  );
}

export function VillageGround() {
  const stones = useMemo(makePathStones, []);

  return (
    <group>
      <OuterSnowfield />
      <DetailGround />
      <PathStones stones={stones} />
      <SnowDrifts />
      <SnowGrass />
      <Footprints />
    </group>
  );
}
