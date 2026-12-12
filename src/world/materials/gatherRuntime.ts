import type { Point } from "../../player/walkPath";
import type { Vector3 } from "three";
import { defineFrameRuntime } from "../../engine";
import { MATERIAL_GATHER_SECONDS } from "../../game/constants";

interface GatherFlight {
  from: Vector3;
  elapsed: number;
}

type WalkAction = "fetch" | "walk" | "build" | "follow" | "skate";
export interface FetchWalk {
  action: WalkAction;
  path?: Point[];
  instanceId: string;
  target: Vector3;
  elapsed: number;
  stalledFor: number;
  closest: number;
}

/**
 * Per-frame state for treasures on their way into the inventory, and for the
 * current tap-directed walk, including its route and arrival action.
 *
 * Both are transient animation state rather than game state: they change every
 * frame, nothing outside the frame loop needs to observe them, and neither
 * belongs in a saved run. `Player` owns the clock — it advances flights and
 * commits each one to the store — while `WorldMaterials` only reads progress.
 */
class GatherRuntime {
  private flights = new Map<string, GatherFlight>();
  private fetch: FetchWalk | null = null;

  /** Starts a treasure's arc out of the snow. Ignores treasures already in flight. */
  beginGather(instanceId: string, from: Vector3) {
    if (this.flights.has(instanceId)) return false;
    this.flights.set(instanceId, { from: from.clone(), elapsed: 0 });
    return true;
  }

  isGathering(instanceId: string) {
    return this.flights.has(instanceId);
  }

  /** 0 at the resting place, 1 in the child's hands, or null if not gathering. */
  gatherProgress(instanceId: string) {
    const flight = this.flights.get(instanceId);
    return flight ? Math.min(1, flight.elapsed / MATERIAL_GATHER_SECONDS) : null;
  }

  /** Advances every flight and hands back the ones that have landed. */
  advanceGathers(delta: number) {
    const landed: string[] = [];
    for (const [instanceId, flight] of this.flights) {
      flight.elapsed += delta;
      if (flight.elapsed >= MATERIAL_GATHER_SECONDS) landed.push(instanceId);
    }
    for (const instanceId of landed) this.flights.delete(instanceId);
    return landed;
  }

  requestFetch(instanceId: string, target: Vector3) {
    this.walkTo(target, "fetch", instanceId);
  }

  walkTo(target: Vector3, action: WalkAction = "walk", instanceId = "") {
    this.fetch = {
      action,
      instanceId,
      target: target.clone(),
      elapsed: 0,
      stalledFor: 0,
      closest: Number.POSITIVE_INFINITY,
    };
  }

  activeFetch() {
    return this.fetch;
  }

  cancelFetch() {
    this.fetch = null;
  }

  /** Nothing is in flight and nobody is being walked anywhere. */
  reset() {
    this.flights.clear();
    this.fetch = null;
  }
}

export const gatherRuntime = defineFrameRuntime("gather", new GatherRuntime());
