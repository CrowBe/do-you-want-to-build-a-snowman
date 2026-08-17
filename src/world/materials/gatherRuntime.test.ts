import { beforeEach, describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { MATERIAL_GATHER_SECONDS } from "../../game/constants";
import { gatherRuntime } from "./gatherRuntime";

const somewhere = new Vector3(1, 0.2, -3);

describe("gathering a treasure", () => {
  beforeEach(() => gatherRuntime.clear());

  it("reports progress across the flight and lands exactly once", () => {
    gatherRuntime.beginGather("carrot-1", somewhere);
    expect(gatherRuntime.gatherProgress("carrot-1")).toBe(0);

    expect(gatherRuntime.advanceGathers(MATERIAL_GATHER_SECONDS / 2)).toEqual([]);
    expect(gatherRuntime.gatherProgress("carrot-1")).toBeCloseTo(0.5);

    expect(gatherRuntime.advanceGathers(MATERIAL_GATHER_SECONDS / 2)).toEqual(["carrot-1"]);
    expect(gatherRuntime.advanceGathers(1)).toEqual([]);
    expect(gatherRuntime.gatherProgress("carrot-1")).toBeNull();
  });

  it("ignores a treasure that is already on its way", () => {
    expect(gatherRuntime.beginGather("carrot-1", somewhere)).toBe(true);
    expect(gatherRuntime.beginGather("carrot-1", somewhere)).toBe(false);
    expect(gatherRuntime.advanceGathers(MATERIAL_GATHER_SECONDS)).toEqual(["carrot-1"]);
  });

  it("keeps the starting point even if the caller reuses its vector", () => {
    const reused = new Vector3(2, 0, 2);
    gatherRuntime.beginGather("branch-1", reused);
    reused.set(99, 99, 99);
    expect(gatherRuntime.isGathering("branch-1")).toBe(true);
  });

  it("holds one fetch walk at a time and gives it up on request", () => {
    gatherRuntime.requestFetch("branch-1", somewhere);
    expect(gatherRuntime.activeFetch()?.instanceId).toBe("branch-1");

    gatherRuntime.requestFetch("scarf-1", somewhere);
    expect(gatherRuntime.activeFetch()?.instanceId).toBe("scarf-1");

    gatherRuntime.cancelFetch();
    expect(gatherRuntime.activeFetch()).toBeNull();
  });
});
