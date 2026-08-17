import type { MoveInput } from "./inputController";

/**
 * A thumb resting on glass is never perfectly still, and a floating stick
 * re-centres under wherever it lands, so the first fraction of travel is ignored.
 */
export const JOYSTICK_DEADZONE = 0.16;

/**
 * Bend in the stick's response, which takes its sensitivity down about 10%.
 *
 * A straight mapping made small pushes cover more ground than a thumb expects,
 * so the travel is eased: roughly a tenth less output through the middle of the
 * stick, tapering to none at the rim, which leaves top speed exactly where it
 * was. Sensitivity comes down without the child getting slower.
 */
export const JOYSTICK_RESPONSE_CURVE = 1.15;

/**
 * Turns a knob offset, in pixels from the stick's anchor, into a move vector.
 *
 * The live part of the travel is re-spread over the full range, so the deadzone
 * costs precision near the centre rather than top speed at the edge, and screen
 * `y` is flipped because down on the glass is forward away from the camera.
 */
export const knobToMove = (offsetX: number, offsetY: number, radius: number): MoveInput => {
  const length = Math.hypot(offsetX, offsetY);
  if (length === 0) return { x: 0, y: 0 };

  const magnitude = Math.min(1, length / radius);
  if (magnitude <= JOYSTICK_DEADZONE) return { x: 0, y: 0 };

  const travel = (magnitude - JOYSTICK_DEADZONE) / (1 - JOYSTICK_DEADZONE);
  const strength = travel ** JOYSTICK_RESPONSE_CURVE;
  return {
    x: (offsetX / length) * strength,
    y: (-offsetY / length) * strength,
  };
};

/** Clamps a raw touch offset to the stick's travel, for drawing the knob. */
export const clampKnob = (offsetX: number, offsetY: number, radius: number) => {
  const length = Math.hypot(offsetX, offsetY);
  const scale = length > radius ? radius / length : 1;
  return { x: offsetX * scale, y: offsetY * scale };
};
