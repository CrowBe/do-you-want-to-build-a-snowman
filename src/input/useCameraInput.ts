import { useEffect } from "react";
import { inputController } from "./inputController";

export function useCameraInput() {
  useEffect(() => {
    let activePointerId: number | null = null;
    let lastX = 0;
    let lastY = 0;
    let activeCanvas: HTMLCanvasElement | null = null;

    const finishOrbit = (pointerId?: number) => {
      if (pointerId !== undefined && activePointerId !== pointerId) return;
      if (activeCanvas) activeCanvas.style.cursor = "grab";
      activePointerId = null;
      activeCanvas = null;
    };

    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof HTMLCanvasElement)) return;
      if (event.pointerType === "mouse" && event.button !== 0 && event.button !== 2) return;
      activePointerId = event.pointerId;
      lastX = event.clientX;
      lastY = event.clientY;
      activeCanvas = event.target;
      activeCanvas.style.cursor = "grabbing";
      activeCanvas.setPointerCapture?.(event.pointerId);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (activePointerId !== event.pointerId) return;
      const deltaX = event.clientX - lastX;
      const deltaY = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;
      inputController.addCameraOrbit(deltaX, deltaY);
      event.preventDefault();
    };

    const onPointerUp = (event: PointerEvent) => finishOrbit(event.pointerId);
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
