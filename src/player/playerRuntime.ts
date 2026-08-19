import { Vector3 } from "three";
import { defineFrameRuntime } from "../engine";
import { PLAYER_START_POSITION } from "../game/constants";
import { VILLAGE_CAMERA } from "../rendering/villageStage";

/**
 * Where the child is, this frame.
 *
 * The first of the frame runtimes, and the one everything else reads: the
 * camera follows it, movement is projected through the yaw it holds, and the
 * spawner keeps treasures away from it. It is deliberately not in the store —
 * it changes sixty times a second and no saved run owns it.
 */
export const playerRuntime = defineFrameRuntime("player", {
  position: new Vector3(...PLAYER_START_POSITION),
  heading: 0,
  cameraYaw: VILLAGE_CAMERA.initialYaw,
  /** True while the child is walking, so the camera knows when to fall in behind. */
  moving: false,
  /** True while a tapped treasure is steering the child rather than the player. */
  autoSteering: false,
  reset() {
    this.position.set(...PLAYER_START_POSITION);
    this.heading = 0;
    this.cameraYaw = VILLAGE_CAMERA.initialYaw;
    this.moving = false;
    this.autoSteering = false;
  },
});
