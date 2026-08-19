import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { frameRuntimes } from "../../engine";
import { MATERIAL_SPAWN_BASE_CHANCE, PLAYER_START_POSITION } from "../constants";
import { useGameStore } from "../state/gameStore";
import { playerRuntime } from "../../player/playerRuntime";
import { gatherRuntime } from "../../world/materials/gatherRuntime";
import { spawnRuntime } from "../../world/materials/spawnRuntime";
import { trailRuntime } from "../../world/village/trailRuntime";
import { risingRuntime } from "../../world/village/risingRuntime";

/**
 * The five per-frame runtimes, and the one thing that has to be true of all of
 * them together: a new run starts from nothing.
 *
 * The store used to reset them from a hand-written list that named two, so a
 * new run inherited treasures still in flight, the trail progress of friends
 * who no longer existed, and the pieces of a place still rising. Registration is
 * what makes that impossible now, and this is what proves it.
 */
describe("starting a new run", () => {
  it("has every frame runtime registered, not just the ones somebody remembered", () => {
    expect(new Set(frameRuntimes.names())).toEqual(
      new Set(["player", "gather", "spawn", "trail", "rising"]),
    );
  });

  it("leaves nothing behind in any of them", () => {
    playerRuntime.position.set(9, 9, 9);
    playerRuntime.heading = 2;
    playerRuntime.moving = true;
    gatherRuntime.beginGather("treasure-in-flight", new Vector3(1, 0, 1));
    gatherRuntime.requestFetch("walking-to-this-one", new Vector3(2, 0, 2));
    // random() of 1 never rolls a spawn, so every tick banks pressure.
    spawnRuntime.advance(60, true, () => 1);
    const loaded = spawnRuntime.pressure;
    trailRuntime.advance("woodland-glade", 0.6);
    risingRuntime.register({
      group: { position: { y: 0 }, scale: { set: () => {} }, rotation: { y: 0 } },
      ring: null,
      restY: 0,
      delay: 0,
      revealedAt: 0,
      spin: 0,
      puff: 0,
    } as never);

    useGameStore.getState().resetGame();

    expect(playerRuntime.position.x).toBe(PLAYER_START_POSITION[0]);
    expect(playerRuntime.moving).toBe(false);
    expect(playerRuntime.heading).toBe(0);
    expect(gatherRuntime.isGathering("treasure-in-flight")).toBe(false);
    expect(gatherRuntime.activeFetch()).toBeNull();
    expect(loaded).toBeGreaterThan(MATERIAL_SPAWN_BASE_CHANCE);
    expect(spawnRuntime.pressure).toBeCloseTo(MATERIAL_SPAWN_BASE_CHANCE);
    expect(trailRuntime.progress("woodland-glade")).toBe(0);
    expect(risingRuntime.count).toBe(0);
  });
});
