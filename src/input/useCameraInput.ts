import { useEffect } from "react";
import { CAMERA_PINCH_SENSITIVITY } from "../rendering/villageStage";
import { inputController } from "../engine";

/**
 * Camera gestures on the canvas: drag or swipe to orbit, wheel or pinch to zoom.
 *
 * Touches that land on the joystick or a HUD button never reach here, because
 * those are DOM overlays and this only accepts events whose target is the canvas.
 */
export function useCameraInput() {
  useEffect(() => {
    const active = new Map<number, { x: number; y: number }>();
    let orbitPointerId: number | null = null;
    let activeCanvas: HTMLCanvasElement | null = null;
    let pinchDistance: number | null = null;

    const pinchSpan = () => {
      const [first, second] = [...active.values()];
      return Math.hypot(first.x - second.x, first.y - second.y);
    };

    const endOrbit = () => {
      orbitPointerId = null;
      if (activeCanvas) activeCanvas.style.cursor = "grab";
      activeCanvas = null;
    };

    const releasePointer = (pointerId: number) => {
      active.delete(pointerId);
      if (active.size < 2) pinchDistance = null;
      if (orbitPointerId === pointerId) endOrbit();
      // Whichever finger is left carries on orbiting from where it is now.
      if (orbitPointerId === null && active.size === 1) orbitPointerId = [...active.keys()][0];
    };

    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof HTMLCanvasElement)) return;
      if (event.pointerType === "mouse" && event.button !== 0 && event.button !== 2) return;
      active.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (active.size >= 2) {
        // A second finger turns the gesture into a pinch; orbiting would fight it.
        endOrbit();
        pinchDistance = active.size === 2 ? pinchSpan() : null;
        return;
      }

      orbitPointerId = event.pointerId;
      activeCanvas = event.target;
      activeCanvas.style.cursor = "grabbing";
      activeCanvas.setPointerCapture?.(event.pointerId);
    };

    const onPointerMove = (event: PointerEvent) => {
      const previous = active.get(event.pointerId);
      if (!previous) return;
      const deltaX = event.clientX - previous.x;
      const deltaY = event.clientY - previous.y;
      previous.x = event.clientX;
      previous.y = event.clientY;

      if (active.size === 2) {
        const span = pinchSpan();
        if (pinchDistance !== null) inputController.addCameraZoom((pinchDistance - span) * CAMERA_PINCH_SENSITIVITY);
        pinchDistance = span;
        event.preventDefault();
        return;
      }

      if (orbitPointerId !== event.pointerId) return;
      inputController.addCameraOrbit(deltaX, deltaY);
      event.preventDefault();
    };

    const onPointerUp = (event: PointerEvent) => releasePointer(event.pointerId);
    const onWheel = (event: WheelEvent) => {
      if (!(event.target instanceof HTMLCanvasElement)) return;
      inputController.addCameraZoom(event.deltaY);
      event.preventDefault();
    };
    const onContextMenu = (event: MouseEvent) => {
      if (event.target instanceof HTMLCanvasElement) event.preventDefault();
    };

    window.addEventListener("pointerdown", onPointerDown, { capture: true });
    window.addEventListener("pointermove", onPointerMove, { passive: false });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("contextmenu", onContextMenu);

    return () => {
      window.removeEventListener("pointerdown", onPointerDown, { capture: true });
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("contextmenu", onContextMenu);
    };
  }, []);
}
