import { describe, expect, it } from "vitest";
import { PLAYER_START_POSITION, WORLD_FLOOR_HALF_SIZE } from "../../game/constants";
import type { VillageSegmentId } from "../../game/types";
import {
  segmentArea,
  villageWallColliders,
  walkableAreas,
  wallRuns,
  type Area,
} from "./boundaries";
import { SEGMENT_IDS, VILLAGE_SEGMENTS, VILLAGE_WALLS } from "./segmentDefinitions";

const wall = { from: -14, to: 14 };

describe("wall runs", () => {
  it("leaves the wall whole when nothing has been opened", () => {
    expect(wallRuns(wall, [])).toEqual([[-14, 14]]);
  });

  it("cuts a doorway out of the middle", () => {
    expect(wallRuns(wall, [{ from: -5, to: 5 }])).toEqual([[-14, -5], [5, 14]]);
  });

  it("merges doorways that overlap instead of producing a backwards run", () => {
    expect(wallRuns(wall, [{ from: -5, to: 5 }, { from: 3, to: 8 }])).toEqual([[-14, -5], [8, 14]]);
  });

  it("keeps unordered doorways in hand", () => {
    expect(wallRuns(wall, [{ from: 6, to: 9 }, { from: -5, to: -2 }])).toEqual([
      [-14, -5], [-2, 6], [9, 14],
    ]);
  });

  it("drops a wall entirely when the doorway spans it", () => {
    expect(wallRuns(wall, [{ from: -20, to: 20 }])).toEqual([]);
  });
});

describe("village boundary", () => {
  it("closes the village on all four sides before anything is opened", () => {
    const walls = villageWallColliders([]);
    expect(walls).toHaveLength(4);
    // A full-length side: half-extent of 14 along its own axis.
    expect(walls.every((collider) => Math.max(...collider.args) === 14)).toBe(true);
  });

  it("opens the gate as soon as a friend sets off, and walls the place behind it", () => {
    const walking = villageWallColliders([], ["woodland-glade"]);
    // The northern side is now two stretches with a gap between them, and the
    // glade's own three walls stand around what is on the other side of it —
    // otherwise the doorway is a hole out into open snowfield.
    expect(walking.filter((collider) => collider.id.startsWith("village-north"))).toHaveLength(2);
    expect(walking.filter((collider) => collider.id.startsWith("glade"))).toHaveLength(3);
    expect(walking).toHaveLength(8);
  });

  it("adds a revealed place's own walls around it", () => {
    const revealed = villageWallColliders(["woodland-glade"]);
    expect(revealed.filter((collider) => collider.id.startsWith("glade"))).toHaveLength(3);
  });

  it("lets a second-layer place cut its doorway in the first one's far wall", () => {
    const gate = VILLAGE_SEGMENTS["starfall-overlook"].gate;
    expect(gate.wall).toBe("glade-far");

    const both = villageWallColliders(["woodland-glade", "starfall-overlook"]);
    expect(both.filter((collider) => collider.id.startsWith("glade-far"))).toHaveLength(2);
    expect(both.filter((collider) => collider.id.startsWith("overlook"))).toHaveLength(3);
  });

  it("aims every gate at a wall that actually exists", () => {
    const wallIds = new Set(VILLAGE_WALLS.map((item) => item.id));
    for (const segment of Object.values(VILLAGE_SEGMENTS)) {
      expect(wallIds.has(segment.gate.wall), `${segment.id} gate`).toBe(true);
    }
  });

  it("keeps every gate inside the span of the wall it cuts", () => {
    for (const segment of Object.values(VILLAGE_SEGMENTS)) {
      const target = VILLAGE_WALLS.find((item) => item.id === segment.gate.wall)!;
      expect(segment.gate.from, `${segment.id} gate start`).toBeGreaterThanOrEqual(target.from);
      expect(segment.gate.to, `${segment.id} gate end`).toBeLessThanOrEqual(target.to);
    }
  });
});

/**
 * Whether the child can get somewhere she should not be.
 *
 * The walls are a table of numbers, and the ways out of them are the places two
 * of those numbers fail to meet — a corner a wall stops one span short of, a
 * doorway wider than the room behind it. None of that is visible in the table,
 * so it is checked the way the child would find it: flood the world from where
 * she starts and see where the water gets to.
 *
 * She is treated as a point here, and the walls at their true size. That is the
 * most generous reading there is — anywhere a point cannot escape, a body a
 * half-metre across certainly cannot.
 */
const STEP = 0.1;
const FLOOD_BOUND = 34;
const CELLS = Math.round((FLOOD_BOUND * 2) / STEP);
const at = (index: number) => -FLOOD_BOUND + (index + 0.5) * STEP;
const cellOf = (value: number) => Math.floor((value + FLOOD_BOUND) / STEP);
const inside = (area: Area, x: number, z: number) =>
  x >= area.minX && x <= area.maxX && z >= area.minZ && z <= area.maxZ;

/** Everything that has to have risen before a place can be opened at all. */
const reachedThrough = (id: VillageSegmentId): VillageSegmentId[] => {
  const parent = VILLAGE_SEGMENTS[id].requires;
  return parent ? [...reachedThrough(parent), parent] : [];
};

const flood = (revealed: readonly VillageSegmentId[], opening: readonly VillageSegmentId[] = []) => {
  const solid = new Uint8Array(CELLS * CELLS);
  for (const wall of villageWallColliders(revealed, opening)) {
    const [halfX, , halfZ] = wall.args;
    const [x, , z] = wall.position;
    for (let i = Math.max(0, cellOf(x - halfX)); i <= Math.min(CELLS - 1, cellOf(x + halfX)); i += 1) {
      if (Math.abs(at(i) - x) > halfX) continue;
      for (let j = Math.max(0, cellOf(z - halfZ)); j <= Math.min(CELLS - 1, cellOf(z + halfZ)); j += 1) {
        if (Math.abs(at(j) - z) > halfZ) continue;
        solid[i * CELLS + j] = 1;
      }
    }
  }

  const reached = new Uint8Array(CELLS * CELLS);
  const start = cellOf(PLAYER_START_POSITION[0]) * CELLS + cellOf(PLAYER_START_POSITION[2]);
  const queue = [start];
  reached[start] = 1;
  while (queue.length) {
    const cell = queue.pop()!;
    const i = Math.floor(cell / CELLS);
    const j = cell % CELLS;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nextI = i + di;
      const nextJ = j + dj;
      if (nextI < 0 || nextJ < 0 || nextI >= CELLS || nextJ >= CELLS) continue;
      const next = nextI * CELLS + nextJ;
      if (reached[next] || solid[next]) continue;
      reached[next] = 1;
      queue.push(next);
    }
  }

  return {
    /** Somewhere she can reach that no room contains, or `null` if there is none. */
    strayedOutside(areas: readonly Area[]) {
      for (let cell = 0; cell < reached.length; cell += 1) {
        if (!reached[cell]) continue;
        const x = at(Math.floor(cell / CELLS));
        const z = at(cell % CELLS);
        if (!areas.some((area) => inside(area, x, z))) return [x, z] as const;
      }
      return null;
    },
    canReach: (x: number, z: number) => reached[cellOf(x) * CELLS + cellOf(z)] === 1,
  };
};

describe("what the boundary keeps her inside", () => {
  it("shuts her into the village before anything has been opened", () => {
    expect(flood([]).strayedOutside(walkableAreas([]))).toBeNull();
  });

  it("shuts her into the village and the one place, while a friend is still walking to it", () => {
    for (const id of SEGMENT_IDS) {
      // A place behind a place is only ever opened once everything it is
      // reached through is up, so the whole chain stands before this one opens.
      const revealed = reachedThrough(id);
      const world = flood(revealed, [id]);

      expect(world.strayedOutside(walkableAreas(revealed, [id])), `${id} opening`).toBeNull();
      // And the doorway is a doorway: the far end of the route is reachable, or
      // she is watching from behind a wall.
      const [x, , z] = VILLAGE_SEGMENTS[id].route.at(-1)!;
      expect(world.canReach(x, z), `${id} route end`).toBe(true);
    }
  });

  it("shuts her into the village and every place once the whole world is open", () => {
    const world = flood(SEGMENT_IDS);
    expect(world.strayedOutside(walkableAreas(SEGMENT_IDS))).toBeNull();
    for (const id of SEGMENT_IDS) {
      const [x, , z] = VILLAGE_SEGMENTS[id].route.at(-1)!;
      expect(world.canReach(x, z), `${id} route end`).toBe(true);
    }
  });

  it("has floor under every room she can be let into", () => {
    for (const area of walkableAreas(SEGMENT_IDS)) {
      for (const edge of [area.minX, area.maxX, area.minZ, area.maxZ]) {
        expect(Math.abs(edge)).toBeLessThanOrEqual(WORLD_FLOOR_HALF_SIZE);
      }
    }
  });

  it("draws each place's room off the walls it owns", () => {
    // The glade is the shape of its own three walls and the village edge it
    // hangs off: 12 across, and 7.2 deep from the boundary.
    expect(segmentArea("woodland-glade")).toEqual({ minX: -6, maxX: 6, minZ: 14, maxZ: 21.2 });
  });
});
