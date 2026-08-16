import { useRef, useState } from "react";
import { inputController } from "../input/inputController";
import { useGameStore } from "../game/state/gameStore";

const JOYSTICK_RADIUS = 42;

export function TouchControls() {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const target = useGameStore((state) => state.interactionTarget);
  const mode = useGameStore((state) => state.mode);

  const updateJoystick = (clientX: number, clientY: number) => {
    const bounds = base.current?.getBoundingClientRect();
    if (!bounds) return;
    const rawX = clientX - (bounds.left + bounds.width / 2);
    const rawY = clientY - (bounds.top + bounds.height / 2);
    const length = Math.hypot(rawX, rawY);
    const scale = length > JOYSTICK_RADIUS ? JOYSTICK_RADIUS / length : 1;
    const next = { x: rawX * scale, y: rawY * scale };
    setKnob(next);
    inputController.setTouchMove({ x: next.x / JOYSTICK_RADIUS, y: -next.y / JOYSTICK_RADIUS });
  };

  const resetJoystick = () => {
    setKnob({ x: 0, y: 0 });
    inputController.setTouchMove({ x: 0, y: 0 });
  };

  if (mode !== "exploring") return null;

  return (
    <div className="touch-controls">
      <div
        ref={base}
        className="joystick"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          updateJoystick(event.clientX, event.clientY);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) updateJoystick(event.clientX, event.clientY);
        }}
        onPointerUp={resetJoystick}
        onPointerCancel={resetJoystick}
      >
        <span className="joystick-arrows">＋</span>
        <span className="joystick-knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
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
          <span>{target?.kind === "material" ? "+" : target?.kind === "buildSite" ? "✦" : "!"}</span>
          {target?.kind === "material" ? "Take" : target?.kind === "buildSite" ? "Build" : "Look"}
        </button>
      </div>
    </div>
  );
}
