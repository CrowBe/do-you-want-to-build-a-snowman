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
 * A wall stands once its owner exists, and a doorway is cut the moment a friend
 * sets off for the place beyond it — not when they arrive — so the child can
 * follow them out along the opening path rather than waiting at a closed edge.
 */
export const villageWallColliders = (
  revealed: readonly VillageSegmentId[],
  opening: readonly VillageSegmentId[] = [],
): WallCollider[] => {
  const standing = VILLAGE_WALLS.filter(
    (wall) => wall.owner === "village" || revealed.includes(wall.owner),
  );
  const openGates: SegmentGate[] = [...revealed, ...opening].map(
    (id) => VILLAGE_SEGMENTS[id].gate,
  );

  return standing.flatMap((wall) => {
    const gates = openGates.filter((gate) => gate.wall === wall.id);
    return wallRuns(wall, gates).map((run, index) => colliderFor(wall, run, index));
  });
};
