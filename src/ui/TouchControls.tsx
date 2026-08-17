import { useRef, useState } from "react";
import { inputController } from "../input/inputController";
import { clampKnob, knobToMove } from "../input/joystick";
import { useGameStore } from "../game/state/gameStore";

const JOYSTICK_RADIUS = 54;

interface Anchor {
  /** Where the stick planted itself, in client pixels. */
  x: number;
  y: number;
}

/**
 * A floating joystick. It appears under the thumb anywhere in the lower-left of
 * the screen rather than waiting at one fixed spot, so playing never starts with
 * looking down to find a control. A resting ghost still shows where to reach.
 */
export function TouchControls() {
  // The anchor lives in a ref as well as in state: a pointermove can arrive
  // before React has re-rendered, and the first flick of the thumb is the one
  // that must not be dropped.
  const anchor = useRef<Anchor | null>(null);
  const [stick, setStick] = useState<{ anchor: Anchor; x: number; y: number } | null>(null);
  const target = useGameStore((state) => state.interactionTarget);
  const mode = useGameStore((state) => state.mode);

  const updateJoystick = (clientX: number, clientY: number) => {
    const planted = anchor.current;
    if (!planted) return;
    const rawX = clientX - planted.x;
    const rawY = clientY - planted.y;
    setStick({ anchor: planted, ...clampKnob(rawX, rawY, JOYSTICK_RADIUS) });
    inputController.setTouchMove(knobToMove(rawX, rawY, JOYSTICK_RADIUS));
  };

  const releaseJoystick = () => {
    anchor.current = null;
    setStick(null);
    inputController.setTouchMove({ x: 0, y: 0 });
  };

  if (mode !== "exploring") return null;

  return (
    <div className="touch-controls">
      <div
        className="joystick-zone"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          anchor.current = { x: event.clientX, y: event.clientY };
          updateJoystick(event.clientX, event.clientY);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            updateJoystick(event.clientX, event.clientY);
          }
        }}
        onPointerUp={releaseJoystick}
        onPointerCancel={releaseJoystick}
      >
        <div
          className={stick ? "joystick active" : "joystick"}
          style={stick ? { left: stick.anchor.x, top: stick.anchor.y } : undefined}
        >
          <span className="joystick-arrows">＋</span>
          <span className="joystick-knob" style={{ transform: `translate(${stick?.x ?? 0}px, ${stick?.y ?? 0}px)` }} />
        </div>
      </div>
      <div className="action-buttons">
        <button
          className="jump-button"
          onPointerDown={(event) => {
            event.preventDefault();
            inputController.queueJump();
          }}
        >
          <span>↑</span>
          Jump
        </button>
        <button
          className={target ? "interact-button ready" : "interact-button"}
          disabled={!target}
          onPointerDown={(event) => {
            event.preventDefault();
            inputController.queueInteract();
          }}
        >
          <span>✦</span>
          Build
        </button>
      </div>
    </div>
  );
}
