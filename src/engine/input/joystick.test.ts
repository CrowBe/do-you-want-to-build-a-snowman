import { describe, expect, it } from "vitest";
import { JOYSTICK_DEADZONE, clampKnob, knobToMove } from "./joystick";

const RADIUS = 54;

describe("floating joystick", () => {
  it("ignores a thumb that has barely moved off its anchor", () => {
    expect(knobToMove(RADIUS * 0.1, 0, RADIUS)).toEqual({ x: 0, y: 0 });
    expect(knobToMove(0, 0, RADIUS)).toEqual({ x: 0, y: 0 });
  });

  it("still reaches full speed at the edge of the travel despite the deadzone", () => {
    const move = knobToMove(RADIUS, 0, RADIUS);
    expect(Math.hypot(move.x, move.y)).toBeCloseTo(1);
  });

  it("keeps pushing past the edge at full speed rather than overshooting", () => {
    const move = knobToMove(RADIUS * 3, 0, RADIUS);
    expect(Math.hypot(move.x, move.y)).toBeCloseTo(1);
  });

  it("treats down on the glass as forward away from the camera", () => {
    expect(knobToMove(0, RADIUS, RADIUS).y).toBeCloseTo(-1);
    expect(knobToMove(0, -RADIUS, RADIUS).y).toBeCloseTo(1);
  });

  it("scales smoothly from the edge of the deadzone", () => {
    const justLive = knobToMove(RADIUS * (JOYSTICK_DEADZONE + 0.001), 0, RADIUS);
    expect(Math.hypot(justLive.x, justLive.y)).toBeLessThan(0.01);
    const halfway = knobToMove(RADIUS * ((1 + JOYSTICK_DEADZONE) / 2), 0, RADIUS);
    expect(Math.hypot(halfway.x, halfway.y)).toBeGreaterThan(0.4);
    expect(Math.hypot(halfway.x, halfway.y)).toBeLessThan(0.5);
  });

  /**
   * The eased response is what takes the stick's sensitivity down: gentler
   * through the middle of the travel, unchanged where it matters for speed.
   */
  it("gives about a tenth less than straight travel through the middle", () => {
    const halfway = knobToMove(RADIUS * ((1 + JOYSTICK_DEADZONE) / 2), 0, RADIUS);
    expect(Math.hypot(halfway.x, halfway.y)).toBeCloseTo(0.45, 2);
  });

  it("holds the drawn knob inside the stick", () => {
    expect(clampKnob(RADIUS * 4, 0, RADIUS)).toEqual({ x: RADIUS, y: 0 });
    expect(clampKnob(10, -12, RADIUS)).toEqual({ x: 10, y: -12 });
  });
});
