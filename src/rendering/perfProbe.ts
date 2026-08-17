import type { Object3D } from "three";
import { useGameStore } from "../game/state/gameStore";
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

export function installPerfProbe(scene: Object3D, renderer: unknown) {
  if (!import.meta.env.DEV) return;
  Object.assign(window, {
    __perf: {
      census: () => censusOf(scene),
      store: useGameStore,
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
    },
  });
}
