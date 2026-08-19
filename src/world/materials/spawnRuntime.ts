import { defineFrameRuntime } from "../../engine";
import {
  MATERIAL_SPAWN_BASE_CHANCE,
  MATERIAL_SPAWN_CHANCE_STEP,
  MATERIAL_SPAWN_TICK_SECONDS,
} from "../../game/constants";

/**
 * The clock the village produces treasures on.
 *
 * Two rules, and they exist for opposite reasons. The chance climbs every time
 * a tick comes up empty, so a quiet spell ends itself instead of being a run of
 * bad luck the player has to sit through. And nothing is rolled at all while
 * the world is at its cap, so pressure banked during a full village is spent
 * the moment something is picked up rather than evaporating — the village feels
 * like it was waiting for room, which is exactly what it was doing.
 *
 * This is per-frame state that no saved run needs, so it lives here rather than
 * in the store, and `MaterialSpawner` owns its clock.
 */

/** Odds of a single tick producing something, after `missed` empty ticks. */
export const spawnChance = (missed: number) =>
  Math.min(1, MATERIAL_SPAWN_BASE_CHANCE + missed * MATERIAL_SPAWN_CHANCE_STEP);

/** A frame after a backgrounded tab is not twenty ticks' worth of treasure. */
const MAX_CATCH_UP_TICKS = 3;

class SpawnRuntime {
  private elapsed = 0;
  private missed = 0;

  /** Only for the tests and the debug probe: how loaded the next tick is. */
  get pressure() {
    return spawnChance(this.missed);
  }

  /**
   * Rolls the clock forward.
   *
   * `hasRoom` is the cap: while it is false the clock still runs but nothing is
   * rolled. Returns true when the village wants to put a treasure down now —
   * the caller finds it a place and reports back with `spawned()`, so a roll
   * that cannot be placed leaves the pressure where it was.
   */
  advance(delta: number, hasRoom: boolean, random: () => number) {
    this.elapsed += delta;
    let ticks = 0;
    while (this.elapsed >= MATERIAL_SPAWN_TICK_SECONDS && ticks < MAX_CATCH_UP_TICKS) {
      this.elapsed -= MATERIAL_SPAWN_TICK_SECONDS;
      ticks += 1;
    }
    if (this.elapsed > MATERIAL_SPAWN_TICK_SECONDS) this.elapsed = 0;
    if (!hasRoom || ticks === 0) return false;

    for (let tick = 0; tick < ticks; tick += 1) {
      if (random() < spawnChance(this.missed)) return true;
      this.missed += 1;
    }
    return false;
  }

  /** A treasure was placed: the next tick starts from the base chance again. */
  spawned() {
    this.missed = 0;
  }

  reset() {
    this.elapsed = 0;
    this.missed = 0;
  }
}

export const spawnRuntime = defineFrameRuntime("spawn", new SpawnRuntime());
