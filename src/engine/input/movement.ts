import type { MoveInput } from "../input/inputController";

export interface WorldMove {
  x: number;
  z: number;
}

export const toCameraRelativeMove = (move: MoveInput, cameraYaw: number): WorldMove => ({
  x: -Math.sin(cameraYaw) * move.y + Math.cos(cameraYaw) * move.x,
  z: -Math.cos(cameraYaw) * move.y - Math.sin(cameraYaw) * move.x,
});
