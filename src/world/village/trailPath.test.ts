import { describe, expect, it } from "vitest";
import { BUILD_SITE_POSITION, WORLD_HALF_SIZE } from "../../game/constants";
import type { Vec3 } from "../../game/types";
import { SEGMENT_IDS, VILLAGE_SEGMENTS } from "./segmentDefinitions";
import { TRAIL_HALF_WIDTH, routeLength, sampleTrail, trailSteps } from "./trailPath";
import { VILLAGE_OBSTACLES, clearanceFrom } from "./villageLayout";

const start: Vec3 = [BUILD_SITE_POSITION[0], 0.1, BUILD_SITE_POSITION[2]];

/** The trail as it is actually drawn, meander and all. */
const drawnTrail = (id: (typeof SEGMENT_IDS)[number]) => {
  const segment = VILLAGE_SEGMENTS[id];
  const origin = segment.trailFrom === undefined ? start : segment.route[segment.trailFrom];
  const tail = segment.trailFrom === undefined ? segment.route : segment.route.slice(segment.trailFrom + 1);
  return sampleTrail(origin, tail);
};

describe("sampling a trail", () => {
  it("walks from the build circle to the end of the route", () => {
    const glade = VILLAGE_SEGMENTS["woodland-glade"];
    const samples = sampleTrail(start, glade.route);
    const finish = glade.route.at(-1)!;

    expect(samples[0].travelled).toBe(0);
    expect(samples.at(-1)!.travelled).toBeCloseTo(routeLength(start, glade.route), 5);
    expect(samples.at(-1)!.position[0]).toBeCloseTo(finish[0]);
    expect(samples.at(-1)!.position[2]).toBeCloseTo(finish[2]);
  });

  it("advances steadily, so the frontier never jumps", () => {
    for (const id of SEGMENT_IDS) {
      const samples = drawnTrail(id);
      for (let index = 1; index < samples.length; index += 1) {
        expect(samples[index].travelled, `${id} sample ${index}`)
          .toBeGreaterThanOrEqual(samples[index - 1].travelled);
      }
    }
  });

  it("opens its walkable ground in order and covers the whole route", () => {
    for (const id of SEGMENT_IDS) {
      const segment = VILLAGE_SEGMENTS[id];
      const origin = segment.trailFrom === undefined ? start : segment.route[segment.trailFrom];
      const tail = segment.trailFrom === undefined ? segment.route : segment.route.slice(segment.trailFrom + 1);
      const steps = trailSteps(origin, tail);

      expect(steps.length, `${id} steps`).toBeGreaterThan(0);
      expect(steps[0].opensAt).toBe(0);
      const covered = steps.reduce((total, step) => total + step.half * 2, 0);
      expect(covered, `${id} coverage`).toBeCloseTo(routeLength(origin, tail), 5);
    }
  });
});

describe("where the trails run", () => {
  it("keeps every path clear of the things already standing in the village", () => {
    for (const id of SEGMENT_IDS) {
      for (const sample of drawnTrail(id)) {
        const [x, , z] = sample.position;
        // Outside the village the trail has open snow to itself.
        if (Math.abs(x) > WORLD_HALF_SIZE || Math.abs(z) > WORLD_HALF_SIZE) continue;
        for (const obstacle of VILLAGE_OBSTACLES) {
          expect(
            clearanceFrom(obstacle, x, z),
            `${id} path at ${x.toFixed(2)},${z.toFixed(2)} vs ${obstacle.label}`,
          ).toBeGreaterThanOrEqual(TRAIL_HALF_WIDTH);
        }
      }
    }
  });

  it("passes through the doorway it opens", () => {
    for (const id of SEGMENT_IDS) {
      const gate = VILLAGE_SEGMENTS[id].gate;
      const nearest = drawnTrail(id).reduce(
        (best, sample) => Math.min(best, Math.hypot(sample.position[0] - gate.position[0], sample.position[2] - gate.position[2])),
        Infinity,
      );
      expect(nearest, `${id} gate`).toBeLessThan(1);
    }
  });
});
