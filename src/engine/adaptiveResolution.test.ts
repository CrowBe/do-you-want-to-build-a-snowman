import { describe, expect, it } from "vitest";
import { createResolutionGovernor } from "./adaptiveResolution";

const run = (governor: ReturnType<typeof createResolutionGovernor>, frame: number, seconds: number) => {
  for (let t = 0; t < seconds; t += frame) governor.sample(frame);
  return governor.dpr;
};

describe("adaptive resolution", () => {
  it("starts sharp and stays sharp on a device that keeps up", () => {
    expect(run(createResolutionGovernor([1, 2]), 1 / 60, 30)).toBe(2);
  });

  it("steps down on a device that cannot keep up, but never below the floor", () => {
    const governor = createResolutionGovernor([1, 2]);
    expect(run(governor, 1 / 30, 2)).toBeLessThan(2);
    expect(run(governor, 1 / 20, 60)).toBe(1);
  });

  it("ignores a single long frame", () => {
    const governor = createResolutionGovernor([1, 2]);
    run(governor, 1 / 60, 2);
    governor.sample(0.2);
    expect(run(governor, 1 / 60, 2)).toBe(2);
  });

  it("climbs back only after a long calm stretch", () => {
    const governor = createResolutionGovernor([1, 2]);
    run(governor, 1 / 30, 3);
    const lowered = governor.dpr;
    expect(run(governor, 1 / 60, 3)).toBe(lowered);
    expect(run(governor, 1 / 60, 10)).toBeGreaterThan(lowered);
  });
});
