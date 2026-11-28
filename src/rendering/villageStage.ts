import { VILLAGE_PALETTE } from "../game/constants";
import type { CameraProfile, PhysicsProfile, StageProfile } from "../engine";

/**
 * How the village is lit, framed and simulated — the whole of what this game
 * tells the harness about its own look.
 *
 * These were fifty lines of JSX and a dozen loose constants before; they are
 * data now because the harness reads them rather than the game writing them
 * out. Everything here is art direction, and every number in it was chosen
 * against the storybook-twilight reference in `docs/art-direction`.
 */
export const WINTER_DUSK: StageProfile = {
  background: VILLAGE_PALETTE.horizon,
  fog: { color: VILLAGE_PALETTE.horizon, near: 30, far: 96 },
  camera: { position: [6, 7.4, -11], fov: 44, near: 0.1, far: 190 },
  dpr: [1, 1.85],
  // Snow albedo sits near white, so the exposure has to leave headroom or every
  // surface clips to the same flat value and the shadow tint dies.
  exposure: 1.14,
  // Cool sky above, snow-bounce below: the split is what tints shadows blue
  // instead of grey, which is the defining note of the reference frames.
  hemisphere: { sky: "#b3d4f2", ground: "#8aa4bd", intensity: 0.44 },
  ambient: { color: "#fff1da", intensity: 0.05 },
  // Low warm key sun for long raking shadows.
  key: {
    position: [-15, 11, -8],
    intensity: 2.0,
    color: "#fff2d2",
    shadow: {
      extent: 17,
      mapSize: 2048,
      near: 1,
      far: 54,
      bias: -0.0002,
      normalBias: 0.03,
      radius: 2.4,
    },
  },
  fills: [
    // Cool sky fill from the opposite side keeps unlit faces readable.
    { position: [12, 8, 10], intensity: 0.24, color: "#9ecdf5" },
    // Faint upward bounce standing in for light kicking off the snow.
    { position: [2, -6, 4], intensity: 0.12, color: "#dceefc" },
  ],
  /**
   * How many point lights exist, ever. The count is fixed because three.js keys
   * shader programs on it: mounting one more light recompiles every material in
   * the scene, which is what used to make opening a new place stall for
   * seconds. Lamps claim from the pool instead — see `engine/lightPool`.
   */
  pointLightBudget: 12,
  // Windows, lamps and the oven glow; sunlit snow sits just under the threshold.
  post: { bloom: { strength: 0.55, radius: 0.5, threshold: 1.05 }, vignette: 0.22 },
};

export const VILLAGE_PHYSICS: PhysicsProfile = {
  gravity: 15,
  timeStep: 1 / 60,
  // Heavy damping is part of the jump's shape: it rounds the top of the arc
  // and takes the float out of the fall.
  damping: 4,
};

/**
 * How the camera rides behind the child.
 *
 * The sensitivities are all 10% down from where they started: a drag that used
 * to swing the village round now moves it about a tenth less, so a thumb-flick
 * reads as a look rather than a spin.
 */
export const VILLAGE_CAMERA: CameraProfile = {
  distance: 12.2,
  height: 8.6,
  initialYaw: Math.PI - 0.55,
  minDistance: 6.4,
  maxDistance: 15.5,
  minHeight: 5.6,
  maxHeight: 12.6,
  smoothing: 4.8,
  lookHeight: 1.05,
  orbitSensitivity: 0.0045,
  pitchSensitivity: 0.0117,
  zoomSensitivity: 0.0072,
  /** Raising the camera also draws it in, so a top-down angle does not shrink her. */
  pitchPullIn: 0.18,
  /**
   * Portrait phones see a narrow slice of the world, so the frame is opened up
   * by lifting the aim point rather than by pushing the camera back — pulling
   * back shrinks the child on the screen where she is already smallest.
   */
  portraitDistanceBoost: 0.06,
  portraitHeightBoost: 0.6,
  portraitLookLift: 0.9,
  autoAlignDelay: 1.1,
  autoAlignRate: 1.7,
};

/** Pinch distance is in pixels, the same units the wheel delta arrives in. */
export const CAMERA_PINCH_SENSITIVITY = 1.71;
