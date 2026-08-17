import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, Vector3 } from "three";
import {
  CAMERA_AUTO_ALIGN_DELAY,
  CAMERA_AUTO_ALIGN_RATE,
  CAMERA_DISTANCE,
  CAMERA_HEIGHT,
  CAMERA_INITIAL_YAW,
  CAMERA_MAX_DISTANCE,
  CAMERA_MAX_HEIGHT,
  CAMERA_MIN_DISTANCE,
  CAMERA_MIN_HEIGHT,
  CAMERA_ORBIT_SENSITIVITY,
  CAMERA_PITCH_SENSITIVITY,
  CAMERA_SMOOTHING,
  CAMERA_ZOOM_SENSITIVITY,
} from "../game/constants";
import { inputController } from "../input/inputController";
import { playerRuntime } from "../player/playerRuntime";
import { frameCamera, shortestTurn, yawBehind } from "./cameraFraming";

const cameraTarget = new Vector3();
const lookTarget = new Vector3();

export function FollowCamera() {
  const yaw = useRef(CAMERA_INITIAL_YAW);
  const height = useRef(CAMERA_HEIGHT);
  const distance = useRef(CAMERA_DISTANCE);
  const sinceManualLook = useRef(CAMERA_AUTO_ALIGN_DELAY);

  useFrame(({ camera, size }, delta) => {
    const cameraInput = inputController.consumeCameraInput();
    yaw.current += cameraInput.x * CAMERA_ORBIT_SENSITIVITY;
    height.current = MathUtils.clamp(
      height.current - cameraInput.y * CAMERA_PITCH_SENSITIVITY,
      CAMERA_MIN_HEIGHT,
      CAMERA_MAX_HEIGHT,
    );
    distance.current = MathUtils.clamp(
      distance.current + cameraInput.zoom * CAMERA_ZOOM_SENSITIVITY,
      CAMERA_MIN_DISTANCE,
      CAMERA_MAX_DISTANCE,
    );

    // One thumb cannot steer and orbit at the same time, so once a touch-steered
    // or self-steering child has been walking for a moment with nobody looking
    // around, the camera drifts around behind her. Keyboard players are left
    // alone: they have a second hand for the camera and expect it to stay put.
    const looking = cameraInput.x !== 0 || cameraInput.y !== 0;
    sinceManualLook.current = looking ? 0 : sinceManualLook.current + delta;
    const wantsAutoAlign =
      playerRuntime.moving &&
      (inputController.isTouchSteering() || playerRuntime.autoSteering) &&
      sinceManualLook.current > CAMERA_AUTO_ALIGN_DELAY;
    if (wantsAutoAlign) {
      const turn = shortestTurn(yaw.current, yawBehind(playerRuntime.heading));
      yaw.current += turn * (1 - Math.exp(-CAMERA_AUTO_ALIGN_RATE * delta));
    }
    playerRuntime.cameraYaw = yaw.current;

    const frame = frameCamera(distance.current, height.current, size.width / size.height);
    cameraTarget.set(
      playerRuntime.position.x + Math.sin(yaw.current) * frame.distance,
      playerRuntime.position.y + frame.height,
      playerRuntime.position.z + Math.cos(yaw.current) * frame.distance,
    );
    camera.position.lerp(cameraTarget, 1 - Math.exp(-CAMERA_SMOOTHING * delta));
    lookTarget.set(
      playerRuntime.position.x,
      playerRuntime.position.y + frame.lookHeight,
      playerRuntime.position.z,
    );
    camera.lookAt(lookTarget);
  });
  return null;
}
