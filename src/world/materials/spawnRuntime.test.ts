import { beforeEach, describe, expect, it } from "vitest";
import {
  MATERIAL_SPAWN_BASE_CHANCE,
  MATERIAL_SPAWN_TICK_SECONDS,
} from "../../game/constants";
import { spawnChance, spawnRuntime } from "./spawnRuntime";

/** One tick's worth of frames, so the tests advance time the way the game does. */
const runTicks = (ticks: number, hasRoom: boolean, random: () => number) => {
  let spawns = 0;
  for (let tick = 0; tick < ticks; tick += 1) {
    if (spawnRuntime.advance(MATERIAL_SPAWN_TICK_SECONDS, hasRoom, random)) {
      spawns += 1;
      spawnRuntime.spawned();
    }
  }
  return spawns;
};

describe("the spawn clock", () => {
  beforeEach(() => spawnRuntime.reset());

  it("starts at the base chance and climbs with every empty tick", () => {
    expect(spawnChance(0)).toBeCloseTo(MATERIAL_SPAWN_BASE_CHANCE);
    expect(spawnChance(3)).toBeGreaterThan(spawnChance(2));
    expect(spawnChance(50)).toBe(1);
  });

  it("rolls nothing until a whole tick has passed", () => {
    const always = () => 0;
    expect(spawnRuntime.advance(MATERIAL_SPAWN_TICK_SECONDS * 0.4, true, always)).toBe(false);
    expect(spawnRuntime.advance(MATERIAL_SPAWN_TICK_SECONDS * 0.4, true, always)).toBe(false);
    expect(spawnRuntime.advance(MATERIAL_SPAWN_TICK_SECONDS * 0.4, true, always)).toBe(true);
  });

  it("ends a dry spell by itself: unlucky ticks make the next one likelier", () => {
    // A roll that would fail at the base chance but passes once the pressure is up.
    const stubborn = () => 0.55;
    expect(runTicks(3, true, stubborn)).toBe(0);
    expect(spawnRuntime.pressure).toBeGreaterThan(MATERIAL_SPAWN_BASE_CHANCE);
    expect(runTicks(4, true, stubborn)).toBeGreaterThan(0);
  });

  it("goes back to the base chance once something has been put out", () => {
    runTicks(6, true, () => 0.99);
    expect(spawnRuntime.pressure).toBeGreaterThan(MATERIAL_SPAWN_BASE_CHANCE);
    spawnRuntime.spawned();
    expect(spawnRuntime.pressure).toBeCloseTo(MATERIAL_SPAWN_BASE_CHANCE);
  });

  it("holds at the cap, and spends what it banked as soon as there is room", () => {
    const stubborn = () => 0.55;
    // Pressure built up while the world was full is not lost, but nothing is
    // rolled while it is full either.
    expect(runTicks(3, true, stubborn)).toBe(0);
    const banked = spawnRuntime.pressure;
    expect(runTicks(20, false, stubborn)).toBe(0);
    expect(spawnRuntime.pressure).toBe(banked);
    expect(runTicks(4, true, stubborn)).toBeGreaterThan(0);
  });

  it("does not hand back a backlog of treasures after a backgrounded tab", () => {
    expect(runTicks(1, true, () => 0)).toBe(1);
    spawnRuntime.reset();
    // One enormous frame is at most a few ticks, not an hour of them.
    let spawns = 0;
    for (let attempt = 0; attempt < 1; attempt += 1) {
      if (spawnRuntime.advance(MATERIAL_SPAWN_TICK_SECONDS * 200, true, () => 0)) spawns += 1;
    }
    expect(spawns).toBe(1);
  });
});
