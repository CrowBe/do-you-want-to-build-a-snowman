import { describe, expect, it } from "vitest";
import { toCameraRelativeMove } from "./movement";

describe("camera-relative movement", () => {
  it("keeps left and right aligned with the screen from the default southern view", () => {
    expect(toCameraRelativeMove({ x: -1, y: 0 }, Math.PI).x).toBeCloseTo(1);
    expect(toCameraRelativeMove({ x: 1, y: 0 }, Math.PI).x).toBeCloseTo(-1);
  });

  it("rotates forward movement with the camera", () => {
    const movement = toCameraRelativeMove({ x: 0, y: 1 }, Math.PI / 2);
    expect(movement.x).toBeCloseTo(-1);
    expect(movement.z).toBeCloseTo(0);
  });

  it("maps right input to the camera's rendered right vector at any yaw", () => {
    const yaw = Math.PI - 0.55;
    const movement = toCameraRelativeMove({ x: 1, y: 0 }, yaw);
    expect(movement.x).toBeCloseTo(Math.cos(yaw));
    expect(movement.z).toBeCloseTo(-Math.sin(yaw));
  });
});
