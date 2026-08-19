import { describe, expect, it } from "vitest";
import { frameCamera, shortestTurn, yawBehind, type CameraProfile } from "./cameraFraming";

const LANDSCAPE = 1280 / 800;
const PORTRAIT = 390 / 844;

/**
 * The framing maths is the harness's, so it is tested against a profile of its
 * own rather than against the village's numbers — which is also what proves the
 * module needs nothing from a game to be exercised.
 */
const PROFILE: CameraProfile = {
  distance: 12.2,
  height: 8.6,
  initialYaw: 0,
  minDistance: 6.4,
  maxDistance: 15.5,
  minHeight: 5.6,
  maxHeight: 12.6,
  smoothing: 4.8,
  lookHeight: 1.05,
  orbitSensitivity: 0.0045,
  pitchSensitivity: 0.0117,
  zoomSensitivity: 0.0072,
  pitchPullIn: 0.18,
  portraitDistanceBoost: 0.06,
  portraitHeightBoost: 0.6,
  portraitLookLift: 0.9,
  autoAlignDelay: 1.1,
  autoAlignRate: 1.7,
};

const CAMERA_MIN_HEIGHT = PROFILE.minHeight;
const CAMERA_MAX_HEIGHT = PROFILE.maxHeight;
const CAMERA_LOOK_HEIGHT = PROFILE.lookHeight;
const framed = (distance: number, height: number, aspect: number) =>
  frameCamera(distance, height, aspect, PROFILE);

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
    const frame = framed(12.2, CAMERA_MIN_HEIGHT, LANDSCAPE);
    expect(frame.distance).toBeCloseTo(12.2);
    expect(frame.height).toBeCloseTo(CAMERA_MIN_HEIGHT);
    expect(frame.lookHeight).toBeCloseTo(CAMERA_LOOK_HEIGHT);
  });

  it("opens a portrait frame by lifting the aim point, not by backing away", () => {
    const landscape = framed(12.2, CAMERA_MIN_HEIGHT, LANDSCAPE);
    const portrait = framed(12.2, CAMERA_MIN_HEIGHT, PORTRAIT);

    expect(portrait.lookHeight).toBeGreaterThan(landscape.lookHeight);
    // The child must not shrink much: the pull-back stays a token amount.
    expect(portrait.distance / landscape.distance).toBeLessThan(1.1);
    expect(portrait.height).toBeGreaterThan(landscape.height);
  });

  it("draws the camera in as it rises, so a steep angle does not shrink the child", () => {
    const low = framed(12.2, CAMERA_MIN_HEIGHT, LANDSCAPE);
    const high = framed(12.2, CAMERA_MAX_HEIGHT, LANDSCAPE);
    expect(high.distance).toBeLessThan(low.distance);
    expect(high.height).toBeGreaterThan(low.height);
  });

  it("stays sane if the orbit height is pushed outside its clamp", () => {
    const frame = framed(12.2, CAMERA_MAX_HEIGHT + 5, LANDSCAPE);
    expect(frame.distance).toBeGreaterThan(0);
    expect(frame.distance).toBeCloseTo(framed(12.2, CAMERA_MAX_HEIGHT, LANDSCAPE).distance);
  });
});
