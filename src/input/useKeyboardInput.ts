import { useEffect } from "react";
import { inputController } from "./inputController";

const INTERACT_KEYS = new Set(["KeyE", "Enter"]);

export const useKeyboardInput = () => {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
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
  }, []);
};
