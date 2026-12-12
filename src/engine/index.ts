/**
 * The harness: everything here is game-agnostic, and it is the whole of what a
 * game may import from.
 *
 * The rule is one-directional and enforced by lint — nothing under `src/engine`
 * may import from the game standing on it. Where the harness needs a number it
 * takes it as an argument (a `StageProfile`, a `CameraProfile`, a light budget);
 * where it needs a value it takes a handle (a `ChaseTarget`, the census's
 * exposed store). That is what makes the folder liftable into a package rather
 * than merely tidy.
 *
 * What is in here, and why each earns its place:
 *
 * - `Stage` — the renderer, tone mapping, shadows, the fixed light pool and the
 *   census probe, behind one profile.
 * - `surfaces` / `shapes` — one material and one geometry per description
 *   rather than one per mesh, which is most of this project's frame budget.
 * - `lightPool` — a fixed number of real lights, claimed rather than mounted.
 * - `frameRuntimes` — per-frame state no saved run owns, registered so a reset
 *   cannot miss one.
 * - `ChaseCamera` / `cameraFraming` — an orbiting follow camera and its
 *   arithmetic, tested without a scene.
 * - `input` — keyboard, touch and joystick normalised into one set of actions.
 * - `PhysicsWorld` / `collision` — fixed boxes and one walking body, as pure
 *   arithmetic rather than a two-megabyte physics engine.
 * - `RepeatedProp` — a prop that repeats and moves as one, described as
 *   positions rather than meshes.
 */

export { Stage, type StageProfile, type KeyLight } from "./Stage";
export type { PostProfile } from "./PostStage";
export { PhysicsWorld, BoxCollider, usePhysics } from "./PhysicsWorld";
export {
  footprintPush,
  advanceCharacter,
  stepCharacter,
  type CharacterBody,
  type CharacterShape,
  type ColliderBox,
  type PhysicsProfile,
} from "./collision";
export { surfaces, shapes, type StandardSurface } from "./surfaces";
export { lightPool, rankLit, type LightClaim, type LightRequest } from "./lightPool";
export { PointLightPool, PooledLight, usePooledLight } from "./PointLightPool";
export { RepeatedProp, type PropInstance } from "./RepeatedProp";
export { ChaseCamera, type ChaseTarget } from "./ChaseCamera";
export {
  frameCamera,
  shortestTurn,
  yawBehind,
  type CameraFrame,
  type CameraProfile,
} from "./cameraFraming";
export { defineFrameRuntime, frameRuntimes, type FrameRuntime } from "./frameRuntimes";
export { censusOf, exposeToCensus, installCensusProbe, type SceneCensus } from "./census";
export { inputController, type MoveInput } from "./input/inputController";
export {
  knobToMove,
  clampKnob,
  JOYSTICK_DEADZONE,
  JOYSTICK_RESPONSE_CURVE,
} from "./input/joystick";
export { toCameraRelativeMove, type WorldMove } from "./input/movement";
export type { Vec3 } from "./types";
