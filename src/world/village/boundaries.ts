import { WORLD_HALF_SIZE } from "../../game/constants";
import type { VillageSegmentId } from "../../game/types";
import {
  VILLAGE_SEGMENTS,
  VILLAGE_WALLS,
  type SegmentGate,
  type VillageWall,
} from "./segmentDefinitions";

/** Half-extents and centre of one box collider, ready for `CuboidCollider`. */
export interface WallCollider {
  id: string;
  args: [number, number, number];
  position: [number, number, number];
}

const WALL_HEIGHT = 1.5;
const WALL_CENTRE_Y = 1.2;
const WALL_THICKNESS = 0.3;
/** A run shorter than this is a sliver nobody can walk into; drop it. */
const MIN_RUN = 0.05;

/**
 * The stretches of a wall left standing once its doorways are cut out.
 *
 * Exported on its own because this is the whole of the interesting logic: given
 * a wall and the holes punched in it, what is left? Overlapping and
 * out-of-order gates are merged first, so two segments sharing a wall can never
 * produce a negative-length run.
 */
export const wallRuns = (
  wall: Pick<VillageWall, "from" | "to">,
  gates: readonly { from: number; to: number }[],
): [number, number][] => {
  const holes = gates
    .map((gate) => [Math.max(wall.from, Math.min(gate.from, gate.to)), Math.min(wall.to, Math.max(gate.from, gate.to))] as [number, number])
    .filter(([from, to]) => to > from)
    .sort((left, right) => left[0] - right[0]);

  const runs: [number, number][] = [];
  let cursor = wall.from;
  for (const [from, to] of holes) {
    if (from - cursor > MIN_RUN) runs.push([cursor, from]);
    cursor = Math.max(cursor, to);
  }
  if (wall.to - cursor > MIN_RUN) runs.push([cursor, wall.to]);
  return runs;
};

const colliderFor = (wall: VillageWall, [from, to]: [number, number], index: number): WallCollider => {
  const half = (to - from) / 2;
  const centre = from + half;
  return wall.axis === "x"
    ? {
      id: `${wall.id}-${index}`,
      args: [half, WALL_HEIGHT, WALL_THICKNESS],
      position: [centre, WALL_CENTRE_Y, wall.at],
    }
    : {
      id: `${wall.id}-${index}`,
      args: [WALL_THICKNESS, WALL_HEIGHT, half],
      position: [wall.at, WALL_CENTRE_Y, centre],
    };
};

/**
 * Every wall collider the world needs right now.
 *
 * A doorway is cut the moment a friend sets off for the place beyond it — not
 * when they arrive — so the child can follow them out along the opening path
 * rather than waiting at a closed edge. The walls of that place go up at the
 * same moment, for the same reason: a doorway into a place whose own walls are
 * not there yet is a hole in the boundary, and what is on the other side of it
 * is empty snowfield all the way to the horizon.
 */
export const villageWallColliders = (
  revealed: readonly VillageSegmentId[],
  opening: readonly VillageSegmentId[] = [],
): WallCollider[] => {
  const open = [...revealed, ...opening];
  const standing = VILLAGE_WALLS.filter(
    (wall) => wall.owner === "village" || open.includes(wall.owner),
  );
  const openGates: SegmentGate[] = open.map((id) => VILLAGE_SEGMENTS[id].gate);

  return standing.flatMap((wall) => {
    const gates = openGates.filter((gate) => gate.wall === wall.id);
    return wallRuns(wall, gates).map((run, index) => colliderFor(wall, run, index));
  });
};

/** A rectangle of ground, in world coordinates. */
export interface Area {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** The starting village: the one room that is there from the first frame. */
export const VILLAGE_AREA: Area = {
  minX: -WORLD_HALF_SIZE,
  maxX: WORLD_HALF_SIZE,
  minZ: -WORLD_HALF_SIZE,
  maxZ: WORLD_HALF_SIZE,
};

/**
 * The ground a place covers, read off the walls it owns.
 *
 * A place is a room, so its own walls draw its outline — the one side it does
 * not own is the wall it hangs off, which is already standing. Deriving the
 * room rather than authoring it a second time is what keeps the two from
 * drifting apart, and it gives `boundaries.test.ts` something to check the
 * walls against: everywhere the child can walk should be inside one of these.
 */
export const segmentArea = (id: VillageSegmentId): Area => {
  const walls = VILLAGE_WALLS.filter((wall) => wall.owner === id);
  const area = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };

  for (const wall of walls) {
    const [alongMin, alongMax] = [Math.min(wall.from, wall.to), Math.max(wall.from, wall.to)];
    const [x, z] = wall.axis === "x"
      ? [[alongMin, alongMax], [wall.at, wall.at]]
      : [[wall.at, wall.at], [alongMin, alongMax]];
    area.minX = Math.min(area.minX, x[0]);
    area.maxX = Math.max(area.maxX, x[1]);
    area.minZ = Math.min(area.minZ, z[0]);
    area.maxZ = Math.max(area.maxZ, z[1]);
  }

  return area;
};

/**
 * Every room the child is allowed in right now: the village, plus each place
 * that has risen or is being opened for her.
 */
export const walkableAreas = (
  revealed: readonly VillageSegmentId[],
  opening: readonly VillageSegmentId[] = [],
): Area[] => [VILLAGE_AREA, ...[...revealed, ...opening].map(segmentArea)];
