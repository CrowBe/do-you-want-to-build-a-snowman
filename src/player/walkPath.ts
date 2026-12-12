import { footprintPush, type ColliderBox } from "../engine";
import { PLAYER_SHAPE, WORLD_FLOOR_HALF_SIZE } from "../game/constants";

export interface Point {
  x: number;
  z: number;
}

const STEP = 0.4;
const RADIUS = PLAYER_SHAPE.radius + 0.05;

/** Search from the actual feet, so the first step never snaps onto a grid.
 * For taps inside scenery or outside the gate, keep the closest reachable spot. */
export function walkPath(from: Point, to: Point, boxes: Iterable<ColliderBox>): Point[] {
  const walls = Array.from(boxes).filter((box) => box.y + box.hy > PLAYER_SHAPE.stepHeight + 0.02);
  const clear = (x: number, z: number) =>
    Math.max(Math.abs(x), Math.abs(z)) < WORLD_FLOOR_HALF_SIZE &&
    !walls.some((box) => footprintPush(box, x, z, RADIUS));
  function visible(a: Point, b: Point) {
    const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.12);
    for (let i = 1; i <= steps; i++) {
      if (!clear(a.x + ((b.x - a.x) * i) / steps, a.z + ((b.z - a.z) * i) / steps)) return false;
    }
    return true;
  }
  // A leader's live Vector3 keeps moving. Measure progress towards the point
  // we planned for so walking at the same pace never looks like a stall.
  const destination = { x: to.x, z: to.z };
  if (visible(from, to)) return [destination];
  const distance = (p: Point) => Math.hypot(p.x - to.x, p.z - to.z);
  const queue = [{ x: from.x, z: from.z, parent: -1 }];
  const seen = new Set([0]);
  let best = 0;
  for (let i = 0; i < queue.length; i++) {
    const here = queue[i];
    if (distance(here) < distance(queue[best])) best = i;
    if (distance(here) < STEP * 0.75) break;
    for (const [dx, dz] of [
      [STEP, 0],
      [-STEP, 0],
      [0, STEP],
      [0, -STEP],
    ]) {
      const x = here.x + dx,
        z = here.z + dz;
      const key = Math.round((x - from.x) / STEP) * 512 + Math.round((z - from.z) / STEP);
      if (seen.has(key)) continue;
      seen.add(key);
      if (clear(x, z)) queue.push({ x, z, parent: i });
    }
  }
  const result: Point[] = [];
  if (distance(queue[best]) > 0.001 && visible(queue[best], to)) result.push(destination);
  for (let i = best; i > 0;) {
    const end = queue[i];
    result.unshift({ x: end.x, z: end.z });
    i = end.parent;
    while (i > 0 && visible(queue[queue[i].parent], end)) i = queue[i].parent;
  }
  return result;
}
