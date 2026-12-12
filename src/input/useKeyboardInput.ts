import { useEffect } from "react";
import { inputController } from "../engine";

const INTERACT_KEYS = new Set(["KeyE", "Enter"]);

export const useKeyboardInput = (enabled: boolean) => {
  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || (event.target instanceof HTMLButtonElement && ["Space", "Enter"].includes(event.code))) return;
      inputController.setKey(event.code, true);
      if (INTERACT_KEYS.has(event.code)) inputController.queueInteract();
      if (event.code === "Space") {
        event.preventDefault();
        inputController.queueJump();
      }
    };
    const onKeyUp = (event: KeyboardEvent) => inputController.setKey(event.code, false);
    const onBlur = () => inputController.clear();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [enabled]);
};
