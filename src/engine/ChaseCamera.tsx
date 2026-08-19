import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, Vector3 } from "three";
import { inputController } from "./input/inputController";
import { frameCamera, shortestTurn, yawBehind, type CameraProfile } from "./cameraFraming";

/**
 * What a chase camera needs from the thing it follows, and nothing more.
 *
 * A frame runtime holding a character's live position satisfies this by having
 * the right fields — no registration, no adapter object. `cameraYaw` is written
 * back, because movement is projected through the camera's yaw and the camera
 * is the only thing that knows it.
 */
export interface ChaseTarget {
  position: Vector3;
  /** Which way the subject is facing, in radians. */
  heading: number;
  /** True while the subject is travelling, so the camera knows to fall in behind. */
  moving: boolean;
  /** True while something other than the player is steering. */
  autoSteering: boolean;
  cameraYaw: number;
}

const cameraTarget = new Vector3();
const lookTarget = new Vector3();

/**
 * An orbiting camera that rides behind a moving subject.
 *
 * The whole of it — the orbit, its clamps, the screen-shape framing, and the
 * auto-align that swings it behind a thumb-steered subject — sits behind one
 * profile and one target. `cameraFraming` holds the arithmetic so it can be
 * tested without a scene; this is the frame-loop adapter over it.
 */
export function ChaseCamera({ target, profile }: { target: ChaseTarget; profile: CameraProfile }) {
  const yaw = useRef(profile.initialYaw);
  const height = useRef(profile.height);
  const distance = useRef(profile.distance);
  const sinceManualLook = useRef(profile.autoAlignDelay);

  useFrame(({ camera, size }, delta) => {
    const cameraInput = inputController.consumeCameraInput();
    yaw.current += cameraInput.x * profile.orbitSensitivity;
    height.current = MathUtils.clamp(
      height.current - cameraInput.y * profile.pitchSensitivity,
      profile.minHeight,
      profile.maxHeight,
    );
    distance.current = MathUtils.clamp(
      distance.current + cameraInput.zoom * profile.zoomSensitivity,
      profile.minDistance,
      profile.maxDistance,
    );

    // One thumb cannot steer and orbit at the same time, so once a touch-steered
    // or self-steering subject has been walking for a moment with nobody looking
    // around, the camera drifts around behind her. Keyboard players are left
    // alone: they have a second hand for the camera and expect it to stay put.
    const looking = cameraInput.x !== 0 || cameraInput.y !== 0;
    sinceManualLook.current = looking ? 0 : sinceManualLook.current + delta;
    const wantsAutoAlign =
      target.moving &&
      (inputController.isTouchSteering() || target.autoSteering) &&
      sinceManualLook.current > profile.autoAlignDelay;
    if (wantsAutoAlign) {
      const turn = shortestTurn(yaw.current, yawBehind(target.heading));
      yaw.current += turn * (1 - Math.exp(-profile.autoAlignRate * delta));
    }
    target.cameraYaw = yaw.current;

    const frame = frameCamera(distance.current, height.current, size.width / size.height, profile);
    cameraTarget.set(
      target.position.x + Math.sin(yaw.current) * frame.distance,
      target.position.y + frame.height,
      target.position.z + Math.cos(yaw.current) * frame.distance,
    );
    camera.position.lerp(cameraTarget, 1 - Math.exp(-profile.smoothing * delta));
    lookTarget.set(target.position.x, target.position.y + frame.lookHeight, target.position.z);
    camera.lookAt(lookTarget);
  });
  return null;
}
