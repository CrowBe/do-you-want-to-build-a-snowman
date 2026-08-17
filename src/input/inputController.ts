export interface MoveInput {
  x: number;
  y: number;
}

interface CameraInput {
  x: number;
  y: number;
  zoom: number;
}

class InputController {
  private keys = new Set<string>();
  private touchMove: MoveInput = { x: 0, y: 0 };
  private cameraInput: CameraInput = { x: 0, y: 0, zoom: 0 };
  private interactQueued = false;
  private jumpQueued = false;

  setKey(code: string, pressed: boolean) {
    if (pressed) this.keys.add(code);
    else this.keys.delete(code);
  }

  setTouchMove(move: MoveInput) {
    this.touchMove = move;
  }

  /**
   * A thumb on the joystick cannot also be dragging the camera, which is what
   * lets `FollowCamera` take the orbit over while touch steering is happening.
   */
  isTouchSteering() {
    return this.touchMove.x !== 0 || this.touchMove.y !== 0;
  }

  getMove(): MoveInput {
    const keyboardX = Number(this.keys.has("KeyD") || this.keys.has("ArrowRight")) - Number(this.keys.has("KeyA") || this.keys.has("ArrowLeft"));
    const keyboardY = Number(this.keys.has("KeyW") || this.keys.has("ArrowUp")) - Number(this.keys.has("KeyS") || this.keys.has("ArrowDown"));
    const x = keyboardX || this.touchMove.x;
    const y = keyboardY || this.touchMove.y;
    const length = Math.hypot(x, y);
    return length > 1 ? { x: x / length, y: y / length } : { x, y };
  }

  addCameraOrbit(x: number, y: number) {
    this.cameraInput.x += x;
    this.cameraInput.y += y;
  }

  addCameraZoom(delta: number) {
    this.cameraInput.zoom += delta;
  }

  consumeCameraInput(): CameraInput {
    const input = this.cameraInput;
    this.cameraInput = { x: 0, y: 0, zoom: 0 };
    return input;
  }

  queueInteract() {
    this.interactQueued = true;
  }

  consumeInteract() {
    const queued = this.interactQueued;
    this.interactQueued = false;
    return queued;
  }

  queueJump() {
    this.jumpQueued = true;
  }

  consumeJump() {
    const queued = this.jumpQueued;
    this.jumpQueued = false;
    return queued;
  }

  clear() {
    this.keys.clear();
    this.touchMove = { x: 0, y: 0 };
    this.cameraInput = { x: 0, y: 0, zoom: 0 };
  }
}

export const inputController = new InputController();
