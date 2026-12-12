import { Vector3 } from "three";
import { defineFrameRuntime, type CharacterBody } from "../engine";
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
const [startX, startY, startZ] = PLAYER_START_POSITION;
const position = new Vector3(startX, startY, startZ);

export const playerRuntime = defineFrameRuntime("player", {
  position,
  /** Her physical body. Its position *is* `position`, so there is one copy of where she is. */
  body: { position, velocity: { x: 0, y: 0, z: 0 }, grounded: false } as CharacterBody,
  heading: 0,
  skatingTime: 0,
  twirl: 0,
  leader: new Vector3(),
  cameraYaw: VILLAGE_CAMERA.initialYaw,
  /** True while the child is walking, so the camera knows when to fall in behind. */
  moving: false,
  /** True while a tapped treasure is steering the child rather than the player. */
  autoSteering: false,
  reset() {
    this.position.set(startX, startY, startZ);
    this.body.velocity = { x: 0, y: 0, z: 0 };
    this.body.grounded = false;
    this.heading = 0;
    this.skatingTime = this.twirl = 0;
    this.leader.set(0, 0, 0);
    this.cameraYaw = VILLAGE_CAMERA.initialYaw;
    this.moving = false;
    this.autoSteering = false;
  },
});
