import { describe, expect, it } from "vitest";
import { blinkAmount, childPose, type PoseInput } from "./childPose";

const standing: PoseInput = { stride: 0, gait: 0, turn: 0, air: 0, time: 0 };
const walking = (stride: number, extra: Partial<PoseInput> = {}): PoseInput => ({
  ...standing,
  stride,
  gait: 1,
  ...extra,
});

/** A whole cycle, at enough points to catch a sign that flips where it should not. */
const cycle = (input: Partial<PoseInput> = {}) =>
  Array.from({ length: 48 }, (_, index) => childPose(walking((index / 48) * Math.PI * 2, input)));

describe("how the child stands", () => {
  it("stands still without standing frozen", () => {
    const pose = childPose(standing);
    expect(pose.legs.left.swing).toBeCloseTo(0);
    expect(pose.legs.right.swing).toBeCloseTo(0);
    expect(pose.lift).toBeCloseTo(0);
    // The breath and the shift of weight are what is left when the walk is not.
    const later = childPose({ ...standing, time: 1.1 });
    expect(later.breath).not.toBeCloseTo(pose.breath);
    expect(later.sway).not.toBe(pose.sway);
  });

  it("swings each arm against the leg on the same side", () => {
    // Two angles that swing opposite ways multiply out negative — and at the two
    // instants a cycle where both are passing through zero, to zero.
    const opposed = (a: number, b: number) => expect(a * b).toBeLessThanOrEqual(1e-9);
    for (const pose of cycle()) {
      opposed(pose.arms.left.swing, pose.legs.left.swing);
      opposed(pose.arms.right.swing, pose.legs.right.swing);
      // And the two sides against each other, or she is hopping.
      opposed(pose.legs.left.swing, pose.legs.right.swing);
      opposed(pose.arms.left.swing, pose.arms.right.swing);
    }
    // Mid-stride, where the swing is at its widest, they are properly apart.
    const striding = childPose(walking(Math.PI / 2));
    expect(striding.legs.left.swing).toBeLessThan(-0.4);
    expect(striding.legs.right.swing).toBeGreaterThan(0.4);
  });

  it("never bends a knee the wrong way", () => {
    for (const pose of [...cycle(), ...cycle({ air: 1 }), childPose(standing)]) {
      expect(pose.legs.left.knee).toBeGreaterThanOrEqual(0);
      expect(pose.legs.right.knee).toBeGreaterThanOrEqual(0);
      expect(pose.arms.left.bend).toBeGreaterThanOrEqual(0);
      expect(pose.arms.right.bend).toBeGreaterThanOrEqual(0);
    }
  });

  it("folds the knee while the foot is being carried, not while it takes her weight", () => {
    // Her left leg is furthest forward a quarter of a cycle in, and furthest
    // back three quarters in; it is carried through between the two.
    const carried = childPose(walking(0)).legs.left.knee;
    const planted = childPose(walking(Math.PI / 2)).legs.left.knee;
    expect(carried).toBeGreaterThan(planted * 4);
  });

  it("turns the shoulders against the hips", () => {
    for (const pose of cycle()) {
      if (Math.abs(pose.hipTwist) < 1e-6) continue;
      expect(Math.sign(pose.torsoTwist)).toBe(-Math.sign(pose.hipTwist));
    }
  });

  it("rises twice per cycle and never sinks below her standing height", () => {
    const lifts = cycle().map((pose) => pose.lift);
    expect(Math.min(...lifts)).toBeGreaterThanOrEqual(0);
    const peaks = lifts.filter(
      (value, index) =>
        value > lifts[(index + lifts.length - 1) % lifts.length] && value >= lifts[(index + 1) % lifts.length],
    );
    expect(peaks).toHaveLength(2);
  });

  it("walks upright: no lean, no bank, and nothing rolling side to side", () => {
    // The camera rides her, so a lean or a sway is the whole horizon moving.
    for (const pose of [...cycle(), ...cycle({ turn: 1.6 }), ...cycle({ turn: -1.6 })]) {
      expect(pose.leanPitch).toBe(0);
      expect(pose.leanRoll).toBe(0);
      expect(pose.sway).toBe(0);
      // `-0` is what a roll of zero scaled by a negative comes out as.
      expect(Math.abs(pose.headRoll)).toBe(0);
    }
    // Turning hard is no different: she looks into it and stays level.
    const spun = childPose(walking(0, { turn: 40 }));
    expect(spun.leanRoll).toBe(0);
    expect(Math.abs(spun.headRoll)).toBe(0);
  });

  it("still looks into a turn, and still pitches in the air", () => {
    const ahead = childPose(walking(0.4));
    const left = childPose(walking(0.4, { turn: 1.6 }));
    const right = childPose(walking(0.4, { turn: -1.6 }));
    expect(left.headYaw).toBeGreaterThan(ahead.headYaw);
    expect(right.headYaw).toBeLessThan(ahead.headYaw);
    expect(Math.abs(childPose(walking(0, { turn: 40 })).headYaw)).toBeLessThan(0.5);

    // A jump still has a lean in it; the ground never does.
    const airborne = childPose(walking(0.4, { air: 1 }));
    expect(airborne.leanPitch).toBeGreaterThan(0);
    expect(airborne.headPitch).toBeLessThan(0);
    expect(Math.abs(airborne.headPitch)).toBeLessThan(airborne.leanPitch);
  });

  it("tucks both knees and lifts both arms off the ground", () => {
    const airborne = childPose(walking(0.7, { air: 1 }));
    expect(airborne.legs.left.knee).toBeGreaterThan(0.5);
    expect(airborne.legs.right.knee).toBeGreaterThan(0.5);
    expect(airborne.arms.left.swing).toBeLessThan(0);
    expect(airborne.arms.right.swing).toBeLessThan(0);
    // Arms out to the sides, one each way.
    expect(Math.sign(airborne.arms.left.spread)).toBe(-Math.sign(airborne.arms.right.spread));
  });

  it("blends the walk away rather than snapping out of it", () => {
    const half = childPose(walking(1, { gait: 0.5 }));
    const full = childPose(walking(1));
    expect(Math.abs(half.legs.left.swing)).toBeCloseTo(Math.abs(full.legs.left.swing) / 2, 5);
  });

  it("blinks now and then, and has her eyes open the rest of the time", () => {
    let shut = 0;
    let peak = 0;
    for (let frame = 0; frame < 1800; frame += 1) {
      const amount = blinkAmount(frame / 60);
      expect(amount).toBeGreaterThanOrEqual(0);
      expect(amount).toBeLessThanOrEqual(1);
      if (amount > 0) shut += 1;
      peak = Math.max(peak, amount);
    }
    expect(peak).toBeGreaterThan(0.9);
    // Half a minute of frames, and she is blinking through a few of them, not most.
    expect(shut).toBeGreaterThan(0);
    expect(shut / 1800).toBeLessThan(0.1);
  });
});
