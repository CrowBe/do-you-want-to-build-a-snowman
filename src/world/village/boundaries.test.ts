import { describe, expect, it } from "vitest";
import { villageWallColliders, wallRuns } from "./boundaries";
import { VILLAGE_SEGMENTS, VILLAGE_WALLS } from "./segmentDefinitions";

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

  it("opens the gate as soon as a friend sets off, before the place has risen", () => {
    const walking = villageWallColliders([], ["woodland-glade"]);
    // The northern side is now two stretches with a gap between them, and the
    // glade's own walls are not there yet.
    expect(walking).toHaveLength(5);
    expect(walking.some((collider) => collider.id.startsWith("glade"))).toBe(false);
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
