import { describe, expect, it } from "vitest";
import { footprintPush, type ColliderBox } from "../engine";
import { PLAYER_SHAPE } from "../game/constants";
import { steer } from "./steering";
import { gatherRuntime } from "../world/materials/gatherRuntime";
import { walkPath, type Point } from "./walkPath";
import { POND, skatingPose } from "./adventure";

describe("one tap walks", () => {
  const fence: ColliderBox = { x: 0, z: 0, hx: 1.6, hy: 0.5, hz: 0.1, y: 0.5, cos: 1, sin: 0 };
  const from = { x: 0, z: -2 },
    to = { x: 0, z: 2 };
  it("takes a direct walk over a low step", () => {
    expect(walkPath(from, to, [{ ...fence, y: 0.1, hy: 0.1 }])).toEqual([to]);
  });
  it.each([0, 0.6])("takes a clear path around a fence turned by %s radians", (yaw) => {
    const box = { ...fence, cos: Math.cos(yaw), sin: Math.sin(yaw) };
    const path = walkPath(from, to, [box]);
    expect(path.length).toBeGreaterThan(1);
    expect(path.at(-1)?.z).toBeCloseTo(to.z);
    let start = from;
    for (const end of path) {
      for (let i = 0; i <= 100; i++) {
        const x = start.x + ((end.x - start.x) * i) / 100,
          z = start.z + ((end.z - start.z) * i) / 100;
        expect(footprintPush(box, x, z, PLAYER_SHAPE.radius)).toBeNull();
      }
      start = end;
    }
  });
  it("stops at a closed gate", () => {
    const path = walkPath(from, to, [{ ...fence, hx: 40 }]);
    expect(path.at(-1)!.z).toBeLessThan(-PLAYER_SHAPE.radius);
  });
});

it("keeps both skaters apart and on the ice through a full circuit", () => {
  for (let i = 0; i < 70; i++) {
    const child = skatingPose(i / 10, false),
      friend = skatingPose(i / 10, true);
    expect(Math.hypot(child.x - friend.x, child.z - friend.z)).toBeGreaterThan(1.6);
    for (const actor of [child, friend]) {
      expect(Math.hypot((actor.x - POND.x) / 1.95, (actor.z - POND.z) / 1.5)).toBeLessThan(0.7);
    }
  }
});

describe("following a snow friend", () => {
  it("waits for a nearby leader and sets off again when the trail grows", () => {
    gatherRuntime.walkTo(POND, "follow");
    const walk = gatherRuntime.activeFetch()!;
    const feet = { x: 0, z: 0 };
    const next = (leader?: Point) => steer(walk, feet, [], 1 / 60, 1 / 60, leader);
    expect(next({ x: 0, z: 1 })).toBe("wait");
    expect(next({ x: 0, z: 1.9 })).toMatchObject({ x: 0, z: expect.closeTo(0.5) });
    expect(next({ x: 0, z: 3 })).toEqual({ x: 0, z: 1 });
    expect(steer(walk, POND, [], 1 / 60, 1 / 60)).toBe("arrived");
    gatherRuntime.reset();
  });
});

it("can follow one moving position all the way to the glade", () => {
  const feet = { x: 0, z: 0 };
  const leader = { x: 0, z: 0 };
  gatherRuntime.walkTo(POND, "follow");
  const walk = gatherRuntime.activeFetch()!;
  for (let frame = 0; frame < 600; frame++) {
    leader.z += 2 / 60;
    const movement = steer(walk, feet, [], 1 / 60, 1 / 60, leader);
    expect(movement).not.toBe("blocked");
    if (typeof movement !== "string") feet.z += (movement.z * 3.6) / 60;
  }
  expect(feet.z).toBeGreaterThan(17);
  gatherRuntime.reset();
});

it("reaches the ice even when the last grid point falls short of it", () => {
  const fence: ColliderBox = { x: 0, z: 0, hx: 1, hy: 1, hz: 0.1, y: 1, cos: 1, sin: 0 };
  const pond = { x: 0.19, z: 2.19 };
  expect(walkPath({ x: 0, z: -2 }, pond, [fence]).at(-1)).toEqual(pond);
});
