import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, Vector3 } from "three";
import type { Group } from "three";
import {
  BUILD_SITE_POSITION,
  MATERIAL_GATHER_DISTANCE,
  PLAYER_AIR_CONTROL,
  PLAYER_JUMP_VELOCITY,
  PLAYER_MODEL_SCALE,
  PLAYER_MOVE_SPEED,
  PLAYER_SHAPE,
  SNOW_LAYERS_REQUIRED,
  SNOWPERSON_BUILD_DISTANCE,
} from "../game/constants";
import type { InteractionTarget } from "../game/types";
import { useGameStore } from "../game/state/gameStore";
import { advanceCharacter, inputController, toCameraRelativeMove, usePhysics } from "../engine";
import { getMaterial } from "../snowpeople/materials/materialDefinitions";
import { countDraftParts } from "../snowpeople/building/construction";
import { playPickupSound } from "../audio/gameAudio";
import { gatherRuntime } from "../world/materials/gatherRuntime";
import { getRestPose } from "../world/materials/restPoses";
import { ChildModel, collectJoints, type ChildJoints } from "./ChildModel";
import { childPose } from "./childPose";
import { steer } from "./steering";
import { skatingPose } from "./adventure";
import { playerRuntime } from "./playerRuntime";

const gatherOrigin = new Vector3();

const distanceSquared2d = (a: readonly number[], b: readonly number[]) => {
  const x = a[0] - b[0];
  const z = a[2] - b[2];
  return x * x + z * z;
};

const findInteractionTarget = (position: readonly number[]): InteractionTarget => {
  if (distanceSquared2d(position, BUILD_SITE_POSITION) >= SNOWPERSON_BUILD_DISTANCE ** 2) return null;
  const state = useGameStore.getState();
  const partCount = countDraftParts(state.snowDraft.loadout);
  const label = state.snowDraft.snowLayers < SNOW_LAYERS_REQUIRED
    ? `Shape the snow body · ${state.snowDraft.snowLayers}/${SNOW_LAYERS_REQUIRED}`
    : partCount === 5
      ? "Bring your snow friend to life"
      : `Add a snow-friend part · ${partCount}/5`;
  return { kind: "buildSite", label };
};

/**
 * Treasures collect themselves. Walking within arm's reach is the whole
 * interaction, which removes the "line yourself up, then find the button" pair
 * of precise actions that a joystick and a small screen make hardest.
 */
const startNearbyGathers = (position: readonly number[]) => {
  const state = useGameStore.getState();
  const revealed = new Set(state.revealedSegments.map((segment) => segment.id));

  for (const item of state.worldMaterials) {
    if (gatherRuntime.isGathering(item.instanceId)) continue;
    const definition = getMaterial(item.definitionId);
    if (definition.requiresSegment && !revealed.has(definition.requiresSegment)) continue;
    if (distanceSquared2d(position, item.position) >= MATERIAL_GATHER_DISTANCE ** 2) continue;
    gatherOrigin.set(item.position[0], item.position[1] + getRestPose(definition.model).lift, item.position[2]);
    gatherRuntime.beginGather(item.instanceId, gatherOrigin);
  }
};

/** Exponential approach, framerate-independent: the house smoothing curve. */
const approach = (current: number, target: number, rate: number, delta: number) =>
  current + (target - current) * (1 - Math.exp(-rate * delta));

export function Player() {
  const { colliders, profile } = usePhysics();
  const root = useRef<Group>(null);
  const carried = useRef(0);
  // How far a step up has yet to be climbed visually: the body arrives on a
  // deck in one physics step, and the model eases up after it.
  const stepLag = useRef(0);
  const model = useRef<Group>(null);
  const joints = useRef<ChildJoints | null>(null);
  const stride = useRef(0);
  // How much of a walk she is doing, how hard she is turning, and how far off
  // the ground she is — all smoothed, so every one of them is a blend rather
  // than a switch the animation snaps across.
  const gait = useRef(0);
  const turn = useRef(0);
  const air = useRef(0);

  useFrame(({ clock }, delta) => {
    const gameState = useGameStore.getState();
    const body = playerRuntime.body;
    const translation = body.position;
    const velocity = body.velocity;
    const isActive = gameState.mode === "exploring";
    const move = isActive ? inputController.getMove() : { x: 0, y: 0 };
    let worldMove = toCameraRelativeMove(move, playerRuntime.cameraYaw);

    // Plan once per tap. A following child waits just behind the moving friend.
    const errand = gatherRuntime.activeFetch();
    let autoSteering = false;
    if (errand) {
      const missing = errand.action === "fetch" && !gameState.worldMaterials.some(item => item.instanceId === errand.instanceId);
      const latest = gameState.snowPeople.at(-1)?.personality.segmentId;
      const following = errand.action === "follow" && latest && !gameState.revealedSegments.some(s => s.id === latest);
      const steering = missing || !isActive || Math.hypot(move.x, move.y) > 0.12
        ? "blocked"
        : steer(errand, translation, colliders.boxes, delta, profile.timeStep, following ? playerRuntime.leader : undefined);

      if (steering === "arrived" || steering === "blocked") {
        gatherRuntime.cancelFetch();
        if (steering === "arrived" && errand.action === "build") gameState.openBuilder();
        if (steering === "arrived" && errand.action === "skate") {
          playerRuntime.skatingTime = playerRuntime.twirl = 0;
          useGameStore.setState({ mode: "skating", skated: true });
        }
      } else if (steering !== "wait") {
        worldMove = steering;
        autoSteering = true;
      }
    }

    const isGrounded = body.grounded;
    const control = isGrounded ? 1 : PLAYER_AIR_CONTROL;
    velocity.x = worldMove.x * PLAYER_MOVE_SPEED * control;
    velocity.z = worldMove.z * PLAYER_MOVE_SPEED * control;

    if (isActive && inputController.consumeJump() && isGrounded) {
      velocity.y = PLAYER_JUMP_VELOCITY;
      body.grounded = false;
    } else if (!isActive) {
      inputController.consumeJump();
    }

    const feetBefore = translation.y;
    carried.current = advanceCharacter(body, colliders.boxes, PLAYER_SHAPE, profile, carried.current, delta);
    if (body.grounded && translation.y - feetBefore > 0.08) stepLag.current += translation.y - feetBefore;
    stepLag.current = approach(stepLag.current, 0, 14, delta);
    if (root.current) {
      root.current.position.set(translation.x, translation.y - stepLag.current, translation.z);
    }

    const skating = gameState.mode === "skating";
    const greeting = gameState.mode === "reveal";
    if (greeting && root.current) {
      // Bring the child in for a cuddle while the friend stretches awake.
      const age = (performance.now() - gameState.snowPeople.at(-1)!.createdAt) / 1000;
      const near = MathUtils.smoothstep(age, 0.35, 1.25);
      root.current.position.x = MathUtils.lerp(translation.x, BUILD_SITE_POSITION[0] + 0.68, near);
      root.current.position.z = MathUtils.lerp(translation.z, BUILD_SITE_POSITION[2] - 0.26, near);
      playerRuntime.heading = -1.25;
    }
    if (skating && root.current) {
      playerRuntime.skatingTime += Math.min(delta, 0.1);
      playerRuntime.twirl = Math.max(0, playerRuntime.twirl - delta);
      const pose = skatingPose(playerRuntime.skatingTime, false);
      root.current.position.set(pose.x, 0.15 + Math.sin(playerRuntime.twirl * Math.PI) * 0.38, pose.z);
      root.current.rotation.y = -playerRuntime.twirl * Math.PI * 2;
      playerRuntime.heading = pose.yaw;
    } else if (root.current) root.current.rotation.y = 0;
    const moving = Math.hypot(worldMove.x, worldMove.z) > 0.1;
    if (moving) playerRuntime.heading = Math.atan2(worldMove.x, worldMove.z);

    // How fast she is *actually* travelling, not how hard she is being pushed:
    // walking into a wall stops the walk cycle instead of running on the spot.
    const pace = Math.min(1, Math.hypot(velocity.x, velocity.z) / PLAYER_MOVE_SPEED);
    gait.current = approach(gait.current, skating ? 0.35 : moving ? pace : 0, 9, delta);
    air.current = approach(air.current, isGrounded ? 0 : 1, 7, delta);
    // A stride that runs off her pace rather than a flag means slowing down is a
    // slower walk rather than the same walk played at the same speed.
    stride.current += delta * (2.1 + 8.4 * gait.current);

    if (model.current) {
      const turnDelta = MathUtils.euclideanModulo(
        playerRuntime.heading - model.current.rotation.y + Math.PI,
        Math.PI * 2,
      ) - Math.PI;
      const turned = turnDelta * (1 - Math.exp(-12 * delta));
      model.current.rotation.y += turned;
      turn.current = approach(turn.current, delta > 0 ? turned / delta : 0, 6, delta);

      // The rig is resolved once. `getObjectByName` walks the whole subtree, and
      // she has twenty joints on a hundred meshes.
      if (!joints.current) joints.current = collectJoints(model.current);
      const rig = joints.current;
      if (rig) {
        const pose = childPose({
          stride: stride.current,
          gait: gait.current,
          turn: turn.current,
          air: air.current,
          time: clock.elapsedTime,
        });

        rig.bob.position.set(pose.sway, pose.lift, 0);
        rig.hips.rotation.y = pose.hipTwist;
        rig.torso.rotation.set(pose.leanPitch + pose.torsoPitch, pose.torsoTwist, pose.leanRoll);
        rig.head.rotation.set(pose.headPitch, pose.headYaw, pose.headRoll);

        for (const side of ["left", "right"] as const) {
          const arm = rig.arms[side];
          const armPose = pose.arms[side];
          arm.shoulder.rotation.set(greeting ? -1.15 : armPose.swing, 0, skating ? (side === "left" ? -1.28 : 1.28) : armPose.spread);
          // The elbow only ever closes, which is towards her front: -x.
          arm.elbow.rotation.x = greeting ? -0.52 : -armPose.bend;

          const leg = rig.legs[side];
          const legPose = pose.legs[side];
          leg.hip.rotation.x = legPose.swing;
          leg.knee.rotation.x = legPose.knee;
          leg.ankle.rotation.x = legPose.ankle;
        }

        // Her eyes squash shut rather than growing an eyelid: at this distance a
        // blink is two frames of a flattened eye, and reads perfectly.
        for (const eye of rig.eyes) eye.scale.y = 1 - pose.blink * 0.88;
        for (const part of rig.trailing) {
          part.rotation.x = pose.trail;
          part.rotation.z = -pose.leanRoll * 0.6;
        }
      }
    }

    // Where she is lives in `playerRuntime` and nowhere else: every component
    // that needs her position reads the runtime.
    playerRuntime.moving = moving;
    playerRuntime.autoSteering = autoSteering;

    // The frame loop owns the gather clock: it starts flights, advances them, and
    // commits each one to the store when it lands. `WorldMaterials` only reads.
    for (const instanceId of gatherRuntime.advanceGathers(delta)) {
      if (gameState.collectMaterial(instanceId)) playPickupSound();
    }

    if (useGameStore.getState().mode === "exploring") {
      startNearbyGathers([translation.x, translation.y, translation.z]);
      const target = findInteractionTarget([translation.x, translation.y, translation.z]);
      gameState.setInteractionTarget(target);
      if (inputController.consumeInteract() && target) gameState.openBuilder();
    } else {
      inputController.consumeInteract();
    }
  });

  return (
    <group ref={root} name="player">
      <group scale={PLAYER_MODEL_SCALE}>
        <ChildModel ref={model} />
      </group>
    </group>
  );
}
