import type { ColliderBox, WorldMove } from "../engine";
import {
  FETCH_STALL_SECONDS,
  FETCH_TIMEOUT_SECONDS,
  MATERIAL_GATHER_DISTANCE,
  PLAYER_MOVE_SPEED,
} from "../game/constants";
import type { FetchWalk } from "../world/materials/gatherRuntime";
import { walkPath, type Point } from "./walkPath";

type Steering = "arrived" | "blocked" | "wait" | WorldMove;

/** Advance just this walk. A moving friend can be caught, but only the final
 * destination ends a follow. Stalls are measured against the next waypoint. */
export function steer(
  walk: FetchWalk,
  feet: Point,
  boxes: Iterable<ColliderBox>,
  delta: number,
  timeStep: number,
  leader?: Point,
): Steering {
  const dt = Math.min(delta, 0.1);
  const goal = leader ?? walk.target;
  const distance = Math.hypot(goal.x - feet.x, goal.z - feet.z);
  const range =
    walk.action === "fetch"
      ? MATERIAL_GATHER_DISTANCE - 0.02
      : walk.action === "build" || walk.action === "follow"
        ? 1.5
        : 0.22;
  if (distance <= range) {
    if (!leader) return "arrived";
    walk.path = undefined;
    walk.stalledFor = walk.elapsed = 0;
    return "wait";
  }

  const end = walk.path?.at(-1);
  if (!end || (walk.action === "follow" && Math.hypot(end.x - goal.x, end.z - goal.z) > 1)) {
    walk.path = walkPath(feet, goal, boxes);
    walk.closest = Infinity;
  }
  const point = walk.path?.[0];
  if (!point) return "blocked";
  const dx = point.x - feet.x,
    dz = point.z - feet.z;
  const reach = Math.hypot(dx, dz);
  if (reach < 0.15) {
    walk.path?.shift();
    walk.closest = Infinity;
    return walk.path?.length || leader ? "wait" : "blocked";
  }

  walk.elapsed += dt;
  if (reach < walk.closest - 0.015) {
    walk.closest = reach;
    walk.stalledFor = 0;
  } else walk.stalledFor += dt;
  if (walk.stalledFor > FETCH_STALL_SECONDS || walk.elapsed > FETCH_TIMEOUT_SECONDS) return "blocked";

  // Ease into the friend's pace rather than stopping and starting on every step.
  const speed = leader ? Math.min(1, (distance - range) * 1.25) : 1;
  const step = Math.max(reach, PLAYER_MOVE_SPEED * Math.max(dt, timeStep));
  return { x: (speed * dx) / step, z: (speed * dz) / step };
}
