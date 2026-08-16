import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, Vector3 } from "three";
import {
  CAMERA_DISTANCE,
  CAMERA_HEIGHT,
  CAMERA_INITIAL_YAW,
  CAMERA_LOOK_HEIGHT,
  CAMERA_MAX_DISTANCE,
  CAMERA_MAX_HEIGHT,
  CAMERA_MIN_DISTANCE,
  CAMERA_MIN_HEIGHT,
  CAMERA_ORBIT_SENSITIVITY,
  CAMERA_PORTRAIT_DISTANCE_BOOST,
  CAMERA_PORTRAIT_HEIGHT_BOOST,
  CAMERA_PITCH_SENSITIVITY,
  CAMERA_SMOOTHING,
  CAMERA_ZOOM_SENSITIVITY,
} from "../game/constants";
import { inputController } from "../input/inputController";
import { playerRuntime } from "../player/playerRuntime";

const cameraTarget = new Vector3();
const lookTarget = new Vector3();

export function FollowCamera() {
  const yaw = useRef(CAMERA_INITIAL_YAW);
  const height = useRef(CAMERA_HEIGHT);
  const distance = useRef(CAMERA_DISTANCE);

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
    playerRuntime.cameraYaw = yaw.current;

    const portraitAmount = 1 - MathUtils.smoothstep(size.width / size.height, 0.55, 0.95);
    const framedDistance = distance.current * (1 + portraitAmount * CAMERA_PORTRAIT_DISTANCE_BOOST);
    const framedHeight = height.current + portraitAmount * CAMERA_PORTRAIT_HEIGHT_BOOST;

    cameraTarget.set(
      playerRuntime.position.x + Math.sin(yaw.current) * framedDistance,
      playerRuntime.position.y + framedHeight,
      playerRuntime.position.z + Math.cos(yaw.current) * framedDistance,
    );
    const blend = 1 - Math.exp(-CAMERA_SMOOTHING * delta);
    camera.position.lerp(cameraTarget, blend);
    lookTarget.set(
      playerRuntime.position.x,
      playerRuntime.position.y + CAMERA_LOOK_HEIGHT,
      playerRuntime.position.z,
    );
    camera.lookAt(lookTarget);
  });
  return null;
}
