import { MathUtils } from "three";
import {
  CAMERA_LOOK_HEIGHT,
  CAMERA_MAX_HEIGHT,
  CAMERA_MIN_HEIGHT,
  CAMERA_PITCH_PULL_IN,
  CAMERA_PORTRAIT_DISTANCE_BOOST,
  CAMERA_PORTRAIT_HEIGHT_BOOST,
  CAMERA_PORTRAIT_LOOK_LIFT,
} from "../game/constants";

/** Shortest signed turn from one heading to another, in radians. */
export const shortestTurn = (from: number, to: number) =>
  MathUtils.euclideanModulo(to - from + Math.PI, Math.PI * 2) - Math.PI;

/** The yaw that puts the camera directly behind a child facing `heading`. */
export const yawBehind = (heading: number) => heading + Math.PI;

export interface CameraFrame {
  distance: number;
  height: number;
  lookHeight: number;
}

/**
 * Turns the orbit's distance and height into the values actually used for a
 * given screen shape.
 *
 * Two corrections, both about keeping the child a usable size on a phone:
 * raising the camera draws it in, so a steep angle does not shrink her; and a
 * portrait screen opens the frame by lifting the aim point — which pushes her
 * down the screen and shows more of what is ahead — rather than by pulling the
 * camera back, which would only make her smaller.
 */
export const frameCamera = (distance: number, height: number, aspect: number): CameraFrame => {
  const portrait = 1 - MathUtils.smoothstep(aspect, 0.55, 0.95);
  const pitch = MathUtils.clamp(
    MathUtils.inverseLerp(CAMERA_MIN_HEIGHT, CAMERA_MAX_HEIGHT, height),
    0,
    1,
  );

  return {
    distance: distance * (1 + portrait * CAMERA_PORTRAIT_DISTANCE_BOOST - pitch * CAMERA_PITCH_PULL_IN),
    height: height + portrait * CAMERA_PORTRAIT_HEIGHT_BOOST,
    lookHeight: CAMERA_LOOK_HEIGHT + portrait * CAMERA_PORTRAIT_LOOK_LIFT,
  };
};
