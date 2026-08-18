import { describe, expect, it } from "vitest";
import { BUILD_SITE_POSITION, WORLD_HALF_SIZE } from "../../game/constants";
import type { SnowPersonLoadout, VillageSegmentId } from "../../game/types";
import { MATERIAL_DEFINITIONS } from "../../snowpeople/materials/materialDefinitions";
import {
  SEGMENT_IDS,
  VILLAGE_SEGMENTS,
  VILLAGE_WALLS,
  availableSegments,
  selectVillageSegment,
} from "./segmentDefinitions";
import { REST_SPOTS } from "../materials/restSpots";
import { TRAIL_HALF_WIDTH, routeLength } from "./trailPath";

const woodlandLoadout: SnowPersonLoadout = {
  nose: "pineCone",
  leftArm: "branch",
  rightArm: "branch",
  headwear: "bucket",
  accessory: "scarf",
};

const everything = SEGMENT_IDS;

describe("choosing where a friend goes", () => {
  it("never sends a friend to a place that is already open", () => {
    for (let opened = 0; opened < everything.length; opened += 1) {
      const revealed = everything.slice(0, opened);
      const choice = selectVillageSegment(woodlandLoadout, revealed, opened);
      expect(choice && revealed.includes(choice.id), `after ${opened} opened`).toBeFalsy();
    }
  });

  it("never sends a friend to a place another friend is already walking to", () => {
    const claimed: VillageSegmentId[] = ["woodland-glade"];
    const choice = selectVillageSegment(woodlandLoadout, [], 0, claimed);
    expect(choice?.id).not.toBe("woodland-glade");
  });

  it("holds a place back until the one it hangs off has risen", () => {
    expect(availableSegments([])).not.toContain("starfall-overlook");
    expect(availableSegments(["woodland-glade"])).toContain("starfall-overlook");
  });

  it("stays home rather than re-opening a village that is fully explored", () => {
    expect(selectVillageSegment(woodlandLoadout, everything, 0)).toBeNull();
  });

  it("stays home when the only place left is spoken for", () => {
    const revealed = everything.filter((id) => id !== "mistlight-harbour");
    expect(selectVillageSegment(woodlandLoadout, revealed, 0, ["mistlight-harbour"])).toBeNull();
  });

  it("picks the place a friend's own traits point at", () => {
    // Pine cone, two branches: woodland and strong, which is the glade's pair.
    expect(selectVillageSegment(woodlandLoadout, [], 0)?.id).toBe("woodland-glade");
  });

  it("fans identical friends out instead of queueing them at one edge", () => {
    const blank: SnowPersonLoadout = {
      nose: "littleStick",
      leftArm: "woodenSpoon",
      rightArm: "woodenSpoon",
      headwear: "saucepan",
      accessory: "buttons",
    };
    const claimed: VillageSegmentId[] = [];
    for (let index = 0; index < 4; index += 1) {
      const choice = selectVillageSegment(blank, [], index, claimed);
      expect(choice).not.toBeNull();
      claimed.push(choice!.id);
    }
    expect(new Set(claimed).size).toBe(4);
  });
});

describe("segment content", () => {
  it("gives every segment somewhere to walk to and a treasure of its own", () => {
    for (const id of SEGMENT_IDS) {
      const segment = VILLAGE_SEGMENTS[id];
      expect(segment.route.length, `${id} route`).toBeGreaterThan(0);
      expect(
        MATERIAL_DEFINITIONS.some((material) => material.requiresSegment === id),
        `${id} treasure`,
      ).toBe(true);
    }
  });

  it("starts every route inside the village and ends it outside", () => {
    const start = [BUILD_SITE_POSITION[0], 0.1, BUILD_SITE_POSITION[2]] as const;
    for (const id of SEGMENT_IDS) {
      const segment = VILLAGE_SEGMENTS[id];
      const finish = segment.route.at(-1)!;
      const outside = Math.abs(finish[0]) > WORLD_HALF_SIZE || Math.abs(finish[2]) > WORLD_HALF_SIZE;
      expect(outside, `${id} destination`).toBe(true);
      expect(routeLength(start, segment.route), `${id} length`).toBeGreaterThan(5);
    }
  });

  it("draws a place-behind-a-place's trail only from where the first one ended", () => {
    for (const id of SEGMENT_IDS) {
      const segment = VILLAGE_SEGMENTS[id];
      if (!segment.requires) {
        expect(segment.trailFrom, `${id} trailFrom`).toBeUndefined();
        continue;
      }
      // Its own path picks up where the path it is reached along stopped: close
      // enough that there is no gap between them, not so far back that the two
      // are drawn over each other.
      expect(segment.trailFrom, `${id} trailFrom`).toBeGreaterThan(0);
      const through = VILLAGE_SEGMENTS[segment.requires].route.at(-1)!;
      const start = segment.route[segment.trailFrom!];
      expect(Math.hypot(start[0] - through[0], start[2] - through[2]), `${id} start`)
        .toBeLessThanOrEqual(TRAIL_HALF_WIDTH);
    }
  });

  it("reaches every place through a doorway in a wall that will be standing", () => {
    for (const id of SEGMENT_IDS) {
      const segment = VILLAGE_SEGMENTS[id];
      const wall = VILLAGE_WALLS.find((item) => item.id === segment.gate.wall)!;
      // A gate is cut either in the village's own boundary or in the far wall of
      // the place this one hangs off — never in a third place's wall, which
      // would be a doorway that opens into somewhere that may not exist.
      expect([segment.requires ?? "village", "village"], `${id} gate owner`).toContain(wall.owner);
    }
  });

  it("keeps every place's own treasure inside that place", () => {
    for (const material of MATERIAL_DEFINITIONS) {
      if (!material.requiresSegment) continue;
      const clearing = VILLAGE_SEGMENTS[material.requiresSegment].clearing;
      for (const spot of REST_SPOTS[material.spawnZone]) {
        const reach = Math.hypot(spot.x - clearing.x, spot.z - clearing.z);
        expect(reach, `${material.id} spot at ${spot.x},${spot.z}`).toBeLessThan(clearing.radius);
      }
    }
  });
});
