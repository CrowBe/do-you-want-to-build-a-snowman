import { describe, expect, it } from "vitest";
import { advanceCharacter, makeBox, type CharacterBody, type ColliderBox } from "./collision";

const SHAPE = { radius: 0.24, height: 1.12, stepHeight: 0.45 };
const PROFILE = { gravity: 15, timeStep: 1 / 60, damping: 4 };
const FLOOR = makeBox([0, -0.5, 0], [50, 0.5, 50]);

const bodyAt = (x: number, y: number, z: number): CharacterBody => ({
  position: { x, y, z },
  velocity: { x: 0, y: 0, z: 0 },
  grounded: false,
});

/** Walk with a fixed horizontal velocity for `seconds`, re-applied each frame like the stick does. */
function walk(body: CharacterBody, boxes: ColliderBox[], vx: number, vz: number, seconds: number) {
  let carried = 0;
  const frame = 1 / 60;
  for (let t = 0; t < seconds; t += frame) {
    body.velocity.x = vx;
    body.velocity.z = vz;
    carried = advanceCharacter(body, boxes, SHAPE, PROFILE, carried, frame);
  }
}

describe("a walking body", () => {
  it("falls onto the floor and stands on it", () => {
    const body = bodyAt(0, 2, 0);
    walk(body, [FLOOR], 0, 0, 2);
    expect(body.position.y).toBeCloseTo(0, 5);
    expect(body.grounded).toBe(true);
  });

  it("stops at a wall rather than passing through it", () => {
    const wall = makeBox([3, 1.5, 0], [0.2, 1.5, 5]);
    const body = bodyAt(0, 0, 0);
    walk(body, [FLOOR, wall], 4, 0, 3);
    expect(body.position.x).toBeLessThanOrEqual(3 - 0.2 - SHAPE.radius + 1e-6);
    expect(body.position.x).toBeGreaterThan(2.4);
    // Pressing into it leaves no speed going into it.
    expect(Math.abs(body.velocity.x)).toBeLessThan(1e-6);
  });

  it("slides along a wall it walks into at an angle", () => {
    const wall = makeBox([3, 1.5, 0], [0.2, 1.5, 20]);
    const body = bodyAt(0, 0, 0);
    walk(body, [FLOOR, wall], 3, 3, 2);
    expect(body.position.x).toBeLessThan(3);
    expect(body.position.z).toBeGreaterThan(4);
  });

  it("is stopped by a turned box along its turned faces", () => {
    // Thin in x and long in z until it is turned a quarter: then it lies across
    // her path, two metres ahead.
    const wall = makeBox([0, 1, 2], [0.2, 1, 5], Math.PI / 2);
    const body = bodyAt(0, 0, 0);
    walk(body, [FLOOR, wall], 0, 4, 2);
    expect(body.position.z).toBeCloseTo(2 - 0.2 - SHAPE.radius, 3);

    // At 45° its corner faces her; she ends up pushed along a face, not through it.
    const diamond = makeBox([0, 1, 3], [1, 1, 1], Math.PI / 4);
    const glancing = bodyAt(0.05, 0, 0);
    walk(glancing, [FLOOR, diamond], 0, 3, 3);
    expect(Math.hypot(glancing.position.x, glancing.position.z - 3)).toBeGreaterThan(1 + SHAPE.radius - 0.05);
  });

  it("steps up onto a low deck without jumping", () => {
    const deck = makeBox([3, 0.2, 0], [1.5, 0.2, 1.5]);
    const body = bodyAt(0, 0, 0);
    walk(body, [FLOOR, deck], 3, 0, 1.5);
    expect(body.position.x).toBeGreaterThan(2);
    expect(body.position.y).toBeCloseTo(0.4, 5);
    expect(body.grounded).toBe(true);
  });

  it("cannot walk onto anything taller than a step", () => {
    const crate = makeBox([3, 0.4, 0], [1, 0.4, 1]);
    const body = bodyAt(0, 0, 0);
    walk(body, [FLOOR, crate], 3, 0, 2);
    expect(body.position.x).toBeLessThan(2);
    expect(body.position.y).toBeCloseTo(0, 5);
  });

  it("can jump onto something too tall to step onto", () => {
    const crate = makeBox([2, 0.3, 0], [1, 0.3, 1]);
    const body = bodyAt(0, 0, 0);
    walk(body, [FLOOR], 0, 0, 0.2);
    body.velocity.y = 5.3;
    body.grounded = false;
    walk(body, [FLOOR, crate], 3, 0, 1);
    expect(body.position.y).toBeCloseTo(0.6, 5);
    expect(body.grounded).toBe(true);
  });

  it("walks off a deck and falls back to the floor", () => {
    const deck = makeBox([0, 0.2, 0], [1, 0.2, 1]);
    const body = bodyAt(0, 0.4, 0);
    walk(body, [FLOOR, deck], 3, 0, 1.5);
    expect(body.position.x).toBeGreaterThan(1.5);
    expect(body.position.y).toBeCloseTo(0, 5);
  });

  it("does not tunnel through the floor after a long stalled frame", () => {
    const body = bodyAt(0, 0, 0);
    advanceCharacter(body, [FLOOR], SHAPE, PROFILE, 0, 5);
    expect(body.position.y).toBeCloseTo(0, 5);
  });
});
