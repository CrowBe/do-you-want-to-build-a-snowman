import { Vector3 } from "three";
import { PLAYER_START_POSITION } from "../game/constants";
import { CAMERA_INITIAL_YAW } from "../game/constants";

export const playerRuntime = {
  position: new Vector3(...PLAYER_START_POSITION),
  heading: 0,
  cameraYaw: CAMERA_INITIAL_YAW,
};
