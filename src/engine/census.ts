import type { Object3D } from "three";
import { frameRuntimes } from "./frameRuntimes";
import { lightPool } from "./lightPool";

/**
 * The counting half of the performance census.
 *
 * What predicts a stall is structural, not temporal: how many materials exist,
 * and whether the number of lights changes when a place opens. Both are
 * hardware-independent, which is why `scripts/perf-census.mjs` can assert them
 * anywhere while frame times could only ever be eyeballed on one machine.
 *
 * The probe is only installed in a dev build, and only reads.
 *
 * It knows nothing about the game standing on it. A game hands it whatever a
 * run needs to be driven from the outside — its store, a debug handle — through
 * `exposeToCensus`, and the counting itself stays the harness's.
 */

export interface SceneCensus {
  objects: number;
  meshes: number;
  instancedMeshes: number;
  sprites: number;
  lights: number;
  /** Lamps, ovens and braziers asking the pool for a light. */
  lightClaims: number;
  /**
   * What the shadow pass redraws every frame. Instanced meshes count once per
   * instance, because that is what the pass actually costs — a single instanced
   * mesh of 120 grass blades is 120 things in the shadow map, not one.
   */
  shadowCasters: number;
  materials: number;
  geometries: number;
  /** Per-frame runtimes registered — see `frameRuntimes`. */
  frameRuntimes: number;
}

export function censusOf(scene: Object3D): SceneCensus {
  const materials = new Set<string>();
  const geometries = new Set<string>();
  const census: SceneCensus = {
    objects: 0,
    meshes: 0,
    instancedMeshes: 0,
    sprites: 0,
    lights: 0,
    lightClaims: lightPool.claims().size,
    shadowCasters: 0,
    materials: 0,
    geometries: 0,
    frameRuntimes: frameRuntimes.names().length,
  };

  scene.traverse((object) => {
    const probed = object as Object3D & {
      isMesh?: boolean;
      isInstancedMesh?: boolean;
      isSprite?: boolean;
      isLight?: boolean;
      count?: number;
      material?: { uuid: string } | { uuid: string }[];
      geometry?: { uuid: string };
    };
    census.objects += 1;
    if (probed.isInstancedMesh) census.instancedMeshes += 1;
    else if (probed.isMesh) census.meshes += 1;
    if (probed.isSprite) census.sprites += 1;
    if (probed.isLight) census.lights += 1;
    if (object.castShadow && probed.isMesh) {
      census.shadowCasters += probed.isInstancedMesh ? (probed.count ?? 1) : 1;
    }
    if (probed.material) {
      for (const material of [probed.material].flat()) materials.add(material.uuid);
    }
    if (probed.geometry) geometries.add(probed.geometry.uuid);
  });

  census.materials = materials.size;
  census.geometries = geometries.size;
  return census;
}

/**
 * What the game has added to the probe. Anything here lands on `window.__perf`
 * beside the harness's own handles, whichever order the two arrive in.
 */
const exposed: Record<string, unknown> = {};

/**
 * Hands the census something game-shaped to drive a run with — the store, most
 * obviously. This is the whole of what the harness knows about a game: a bag of
 * handles it never looks inside.
 */
export function exposeToCensus(handles: Record<string, unknown>) {
  Object.assign(exposed, handles);
  const installed = (window as { __perf?: Record<string, unknown> }).__perf;
  if (installed) Object.assign(installed, handles);
}

export function installCensusProbe(scene: Object3D, renderer: unknown) {
  if (!import.meta.env.DEV) return;
  Object.assign(window, {
    __perf: {
      census: () => censusOf(scene),
      /**
       * Exposed so a timing run can rasterise almost nothing and leave the CPU
       * costs — shader compilation, object construction — as what it measures.
       */
      renderer,
      /**
       * Exposed so a comparison run can frame the same shot twice. R3F's root
       * state hangs off the scene (`scene.__r3f.root`), which is what a harness
       * needs to stop the frame loop, place the camera itself, and render one
       * still — otherwise `FollowCamera` puts the camera back every frame and no
       * two screenshots line up.
       */
      scene,
      ...exposed,
    },
  });
}
