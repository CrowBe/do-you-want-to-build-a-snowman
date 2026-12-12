import { useEffect } from "react";
import { inputController } from "../engine";

/** Mouse and pen can orbit the village. Leave touch entirely to picture taps. */
export function useCameraInput() {
  useEffect(() => {
    let active: { id: number; x: number; y: number; canvas: HTMLCanvasElement } | null = null;
    const release = () => {
      if (active) active.canvas.style.cursor = "";
      active = null;
    };
    const down = (event: PointerEvent) => {
      if (!(event.target instanceof HTMLCanvasElement) || event.pointerType === "touch") return;
      if (event.button !== 0 && event.button !== 2) return;
      release();
      active = { id: event.pointerId, x: event.clientX, y: event.clientY, canvas: event.target };
      event.target.style.cursor = "grabbing";
      event.target.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (!active || active.id !== event.pointerId) return;
      inputController.addCameraOrbit(event.clientX - active.x, event.clientY - active.y);
      active.x = event.clientX;
      active.y = event.clientY;
    };
    const up = (event: PointerEvent) => {
      if (event.pointerId === active?.id) release();
    };
    const wheel = (event: WheelEvent) => {
      if (!(event.target instanceof HTMLCanvasElement)) return;
      inputController.addCameraZoom(event.deltaY);
      event.preventDefault();
    };
    const menu = (event: MouseEvent) => {
      if (event.target instanceof HTMLCanvasElement) event.preventDefault();
    };
    const controller = new AbortController();
    const { signal } = controller;
    window.addEventListener("pointerdown", down, { signal, capture: true });
    window.addEventListener("pointermove", move, { signal });
    window.addEventListener("pointerup", up, { signal });
    window.addEventListener("pointercancel", up, { signal });
    window.addEventListener("blur", release, { signal });
    window.addEventListener("wheel", wheel, { signal, passive: false });
    window.addEventListener("contextmenu", menu, { signal });
    return () => {
      release();
      controller.abort();
    };
  }, []);
}
