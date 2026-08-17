import { describe, expect, it } from "vitest";
import {
  CAMERA_LOOK_HEIGHT,
  CAMERA_MAX_HEIGHT,
  CAMERA_MIN_HEIGHT,
} from "../game/constants";
import { frameCamera, shortestTurn, yawBehind } from "./cameraFraming";

const LANDSCAPE = 1280 / 800;
const PORTRAIT = 390 / 844;

describe("swinging the camera behind the child", () => {
  it("turns the short way around, even across the wrap point", () => {
    // 0.2 to 6.0 is 5.8 the long way round and 0.483 the short way, backwards.
    expect(shortestTurn(0.2, 6.0)).toBeCloseTo(-(0.2 + 2 * Math.PI - 6.0), 6);
    expect(shortestTurn(6.0, 0.2)).toBeCloseTo(0.2 + 2 * Math.PI - 6.0, 6);
    expect(shortestTurn(0.2, 1.4)).toBeCloseTo(1.2, 6);
  });

  it("never asks for a turn longer than half a circle", () => {
    for (let from = -8; from < 8; from += 0.37) {
      for (let to = -8; to < 8; to += 0.41) {
        expect(Math.abs(shortestTurn(from, to))).toBeLessThanOrEqual(Math.PI + 1e-9);
      }
    }
  });

  it("converges on the target heading rather than orbiting past it", () => {
    let yaw = 0;
    const target = yawBehind(1.2);
    for (let step = 0; step < 200; step += 1) yaw += shortestTurn(yaw, target) * 0.1;
    expect(shortestTurn(yaw, target)).toBeCloseTo(0, 4);
  });

  it("puts the camera on the far side of the child from where she is facing", () => {
    const heading = 0.7;
    const yaw = yawBehind(heading);
    // The camera offset is (sin yaw, cos yaw); facing is (sin heading, cos heading).
    expect(Math.sin(yaw)).toBeCloseTo(-Math.sin(heading));
    expect(Math.cos(yaw)).toBeCloseTo(-Math.cos(heading));
  });
});

describe("framing for the screen shape", () => {
  it("leaves a landscape screen framed on the orbit's own distance", () => {
    const frame = frameCamera(12.2, CAMERA_MIN_HEIGHT, LANDSCAPE);
    expect(frame.distance).toBeCloseTo(12.2);
    expect(frame.height).toBeCloseTo(CAMERA_MIN_HEIGHT);
    expect(frame.lookHeight).toBeCloseTo(CAMERA_LOOK_HEIGHT);
  });

  it("opens a portrait frame by lifting the aim point, not by backing away", () => {
    const landscape = frameCamera(12.2, CAMERA_MIN_HEIGHT, LANDSCAPE);
    const portrait = frameCamera(12.2, CAMERA_MIN_HEIGHT, PORTRAIT);

    expect(portrait.lookHeight).toBeGreaterThan(landscape.lookHeight);
    // The child must not shrink much: the pull-back stays a token amount.
    expect(portrait.distance / landscape.distance).toBeLessThan(1.1);
    expect(portrait.height).toBeGreaterThan(landscape.height);
  });

  it("draws the camera in as it rises, so a steep angle does not shrink the child", () => {
    const low = frameCamera(12.2, CAMERA_MIN_HEIGHT, LANDSCAPE);
    const high = frameCamera(12.2, CAMERA_MAX_HEIGHT, LANDSCAPE);
    expect(high.distance).toBeLessThan(low.distance);
    expect(high.height).toBeGreaterThan(low.height);
  });

  it("stays sane if the orbit height is pushed outside its clamp", () => {
    const frame = frameCamera(12.2, CAMERA_MAX_HEIGHT + 5, LANDSCAPE);
    expect(frame.distance).toBeGreaterThan(0);
    expect(frame.distance).toBeCloseTo(frameCamera(12.2, CAMERA_MAX_HEIGHT, LANDSCAPE).distance);
  });
});
