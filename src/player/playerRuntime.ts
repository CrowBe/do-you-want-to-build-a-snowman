import { Vector3 } from "three";
import { CAMERA_INITIAL_YAW, PLAYER_START_POSITION } from "../game/constants";

export const playerRuntime = {
  position: new Vector3(...PLAYER_START_POSITION),
  heading: 0,
  cameraYaw: CAMERA_INITIAL_YAW,
  /** True while the child is walking, so the camera knows when to fall in behind. */
  moving: false,
  /** True while a tapped treasure is steering the child rather than the player. */
  autoSteering: false,
};
