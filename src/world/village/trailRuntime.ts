import { defineFrameRuntime } from "../../engine";
import type { VillageSegmentId } from "../../game/types";

/**
 * How far along its trail each walking friend has got, updated every frame.
 *
 * This lives outside the store for the same reason gathering does: it changes
 * sixty times a second and belongs to no saved run. `SnowPersonActor` owns the
 * clock and writes progress; `SegmentTrail` only reads it.
 */
const progress = new Map<VillageSegmentId, number>();

export const trailRuntime = defineFrameRuntime("trail", {
  advance(segmentId: VillageSegmentId, walked: number) {
    // Never let a trail close behind a friend who stalled or was nudged back.
    progress.set(segmentId, Math.max(progress.get(segmentId) ?? 0, Math.min(1, walked)));
  },
  progress(segmentId: VillageSegmentId) {
    return progress.get(segmentId) ?? 0;
  },
  reset() {
    progress.clear();
  },
});
