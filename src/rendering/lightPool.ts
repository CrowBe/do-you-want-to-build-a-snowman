import type { Object3D } from "three";
import { Vector3 } from "three";

/**
 * Every point light in the world, held in a fixed pool.
 *
 * Three.js keys shader programs on a hash that includes the *number* of lights
 * in the scene, so mounting one more point light invalidates every material
 * there is and recompiles the lot inside that frame. Nothing shares materials
 * here, which means a place opening used to recompile between 1,600 and 2,800
 * shaders — measured at seconds per reveal, and worse with every place opened.
 *
 * So no component mounts a light. Lamps, ovens, braziers and gates *claim* one
 * instead, `PointLightPool` keeps a constant number of real lights alive from
 * the first frame to the last, and the claims nearest the camera are the ones
 * that get lit. The light count never changes, so nothing ever recompiles — and
 * a phone stops paying for forty point lights it cannot see.
 */

export interface LightClaim {
  /**
   * What the light is attached to. Read from the scene rather than stored as a
   * position, so a claim inside a rising piece rides up out of the snow with it
   * and one inside a rotated group lands where the group puts it.
   */
  anchor: Object3D;
  color: string;
  /** Owners may write this every frame: flicker, or a lamp catching light. */
  intensity: number;
  distance: number;
  /** Filled in by the pool. */
  readonly world: Vector3;
}

export type LightRequest = Omit<LightClaim, "world">;

const claims = new Set<LightClaim>();

export const lightPool = {
  claim(request: LightRequest): LightClaim {
    const claim: LightClaim = { ...request, world: new Vector3() };
    claims.add(claim);
    return claim;
  },

  release(claim: LightClaim) {
    claims.delete(claim);
  },

  claims(): ReadonlySet<LightClaim> {
    return claims;
  },

  /** Test seam: the pool outlives a run, the claims in it do not. */
  reset() {
    claims.clear();
  },
};

/**
 * Which claims get the real lights: the nearest ones, with a thumb on the scale
 * for whatever is already lit.
 *
 * Without that stickiness two claims either side of the cutoff swap the moment
 * the camera drifts, and the lamp they share blinks. A claim has to be
 * meaningfully closer than one already burning to take its slot.
 */
export const rankLit = (
  candidates: readonly { distance: number; lit: boolean }[],
  budget: number,
  stickiness = 0.82,
): number[] =>
  candidates
    .map((candidate, index) => ({
      index,
      score: candidate.distance * (candidate.lit ? stickiness : 1),
    }))
    .sort((first, second) => first.score - second.score)
    .slice(0, Math.max(0, budget))
    .map((entry) => entry.index);
