import { MathUtils } from "three";

/**
 * The framing maths a chase camera runs on, as pure functions of a profile.
 *
 * The numbers used to be imported from the village's tuning table, which is
 * what kept a camera that has nothing to do with snow on the game's side of the
 * seam. They are arguments now: a game hands `ChaseCamera` one `CameraProfile`
 * and gets the whole behaviour.
 */

/** Everything a chase camera needs to know, and nothing about what it follows. */
export interface CameraProfile {
  /** Where the orbit starts, before the player has touched it. */
  distance: number;
  height: number;
  initialYaw: number;
  /** What the orbit may be dragged and pinched to. */
  minDistance: number;
  maxDistance: number;
  minHeight: number;
  maxHeight: number;
  /** How fast the camera catches up with the thing it follows. */
  smoothing: number;
  /** How high up the followed thing the camera aims. */
  lookHeight: number;
  /** Gesture sensitivities, in the units the browser reports. */
  orbitSensitivity: number;
  pitchSensitivity: number;
  zoomSensitivity: number;
  /**
   * Raising the camera also draws it in, so a steep angle does not shrink the
   * thing being followed.
   */
  pitchPullIn: number;
  /**
   * Corrections for a narrow screen. A portrait phone sees a slice of the
   * world, and the frame is opened by lifting the aim point rather than by
   * pushing the camera back — pulling back only shrinks the subject where it is
   * already smallest.
   */
  portraitDistanceBoost: number;
  portraitHeightBoost: number;
  portraitLookLift: number;
  /**
   * One thumb cannot steer and orbit at once, so the camera swings itself
   * behind a thumb-steered subject. It waits out deliberate look-arounds first.
   */
  autoAlignDelay: number;
  autoAlignRate: number;
}

/** Shortest signed turn from one heading to another, in radians. */
export const shortestTurn = (from: number, to: number) =>
  MathUtils.euclideanModulo(to - from + Math.PI, Math.PI * 2) - Math.PI;

/** The yaw that puts the camera directly behind a subject facing `heading`. */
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
 * Two corrections, both about keeping the subject a usable size on a phone:
 * raising the camera draws it in, so a steep angle does not shrink her; and a
 * portrait screen opens the frame by lifting the aim point — which pushes her
 * down the screen and shows more of what is ahead — rather than by pulling the
 * camera back, which would only make her smaller.
 */
export const frameCamera = (
  distance: number,
  height: number,
  aspect: number,
  profile: CameraProfile,
): CameraFrame => {
  const portrait = 1 - MathUtils.smoothstep(aspect, 0.55, 0.95);
  const pitch = MathUtils.clamp(
    MathUtils.inverseLerp(profile.minHeight, profile.maxHeight, height),
    0,
    1,
  );

  return {
    distance:
      distance * (1 + portrait * profile.portraitDistanceBoost - pitch * profile.pitchPullIn),
    height: height + portrait * profile.portraitHeightBoost,
    lookHeight: profile.lookHeight + portrait * profile.portraitLookLift,
  };
};
