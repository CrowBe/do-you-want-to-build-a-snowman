import type { Vec3 } from "../../game/types";
import { WORLD_HALF_SIZE } from "../../game/constants";
import { villageGroundHeight } from "./VillageGround";

/**
 * The line a friend treads on their way to a new place, and the shape of the
 * path that opens behind them.
 *
 * The route itself is hand-authored per segment; everything here is the derived
 * geometry both the walker and the trail need to agree on, so the path always
 * opens exactly where the friend's feet went.
 */

export interface TrailSample {
  position: [number, number, number];
  /** Facing of the path at this point, so plates lie along the walk. */
  angle: number;
  /** Distance from the start of the route, for working out what has opened. */
  travelled: number;
  /** Sideways offset used for the parted snow banks. */
  side: [number, number];
}

/** Half-width of the trodden path. Narrow enough to thread between cottages. */
export const TRAIL_HALF_WIDTH = 0.72;

const distance2d = (from: Vec3, to: Vec3) => Math.hypot(to[0] - from[0], to[2] - from[2]);

/** Total walking distance from the build circle to the far end of the route. */
export const routeLength = (start: Vec3, route: readonly Vec3[]) => {
  let total = 0;
  let previous = start;
  for (const point of route) {
    total += distance2d(previous, point);
    previous = point;
  }
  return total;
};

/**
 * Height of the trail at a point. Inside the village it follows the undulating
 * floor; on a segment platform it sits just proud of the slab.
 */
export const trailHeight = (x: number, z: number) =>
  Math.abs(x) < WORLD_HALF_SIZE && Math.abs(z) < WORLD_HALF_SIZE
    ? villageGroundHeight(x, z) + 0.022
    : 0.038;

/**
 * Evenly spaced points along the route, with a slow meander so a path between
 * two authored waypoints still wanders like something walked rather than
 * something surveyed.
 */
export const sampleTrail = (
  start: Vec3,
  route: readonly Vec3[],
  spacing = 0.62,
): TrailSample[] => {
  const samples: TrailSample[] = [];
  let travelled = 0;
  let previous = start;

  for (const point of route) {
    const length = distance2d(previous, point);
    if (length < 1e-4) {
      previous = point;
      continue;
    }
    const angle = Math.atan2(point[0] - previous[0], point[2] - previous[2]);
    const normalX = Math.cos(angle);
    const normalZ = -Math.sin(angle);
    const steps = Math.max(1, Math.round(length / spacing));

    for (let step = 0; step < steps; step += 1) {
      const along = (step / steps) * length;
      const at = travelled + along;
      // Gentle: enough that the lane is not drawn with a ruler, little enough
      // that it still threads the gaps the authored waypoints aimed at.
      const wander = Math.sin(at * 0.72) * 0.09 + Math.sin(at * 1.9) * 0.03;
      const x = previous[0] + Math.sin(angle) * along + normalX * wander;
      const z = previous[2] + Math.cos(angle) * along + normalZ * wander;
      samples.push({
        position: [x, trailHeight(x, z), z],
        angle,
        travelled: at,
        side: [normalX, normalZ],
      });
    }

    travelled += length;
    previous = point;
  }

  const last = route.at(-1) ?? start;
  samples.push({
    position: [last[0], trailHeight(last[0], last[2]), last[2]],
    angle: samples.at(-1)?.angle ?? 0,
    travelled,
    side: samples.at(-1)?.side ?? [1, 0],
  });

  return samples;
};

/**
 * Walkable stretches of the route, one collider per leg between waypoints, so
 * the ground under the path opens in steps as the friend advances rather than
 * all at once.
 */
export interface TrailStep {
  position: [number, number, number];
  rotation: number;
  /** Half-length along the walk. */
  half: number;
  /** Fraction of the whole route that must be walked before this step exists. */
  opensAt: number;
}

export const trailSteps = (start: Vec3, route: readonly Vec3[]): TrailStep[] => {
  const total = routeLength(start, route);
  const steps: TrailStep[] = [];
  let travelled = 0;
  let previous = start;

  for (const point of route) {
    const length = distance2d(previous, point);
    if (length > 1e-4) {
      steps.push({
        position: [(previous[0] + point[0]) / 2, -0.48, (previous[2] + point[2]) / 2],
        rotation: Math.atan2(point[0] - previous[0], point[2] - previous[2]),
        half: length / 2,
        opensAt: total > 0 ? travelled / total : 0,
      });
      travelled += length;
    }
    previous = point;
  }

  return steps;
};
