import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CapsuleCollider, RigidBody, type RapierRigidBody } from "@react-three/rapier";
import { MathUtils, Vector3 } from "three";
import type { Group } from "three";
import {
  BUILD_SITE_POSITION,
  FETCH_STALL_SECONDS,
  FETCH_TIMEOUT_SECONDS,
  MATERIAL_GATHER_DISTANCE,
  PLAYER_AIR_CONTROL,
  PLAYER_GROUNDED_HEIGHT,
  PLAYER_JUMP_VELOCITY,
  PLAYER_MODEL_SCALE,
  PLAYER_MOVE_SPEED,
  PLAYER_START_POSITION,
  SNOW_LAYERS_REQUIRED,
  SNOWPERSON_BUILD_DISTANCE,
} from "../game/constants";
import type { InteractionTarget } from "../game/types";
import { useGameStore } from "../game/state/gameStore";
import { inputController } from "../input/inputController";
import { getMaterial } from "../snowpeople/materials/materialDefinitions";
import { countDraftParts } from "../snowpeople/building/construction";
import { playPickupSound } from "../audio/gameAudio";
import { gatherRuntime } from "../world/materials/gatherRuntime";
import { getRestPose } from "../world/materials/restPoses";
import { ChildModel } from "./ChildModel";
import { toCameraRelativeMove } from "./movement";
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

export function Player() {
  const body = useRef<RapierRigidBody>(null);
  const model = useRef<Group>(null);
  const stride = useRef(0);
  const stateSyncTime = useRef(0);

  useFrame((_, delta) => {
    const rigidBody = body.current;
    if (!rigidBody) return;
    const gameState = useGameStore.getState();
    const translation = rigidBody.translation();
    const velocity = rigidBody.linvel();
    const isActive = gameState.mode === "exploring";
    const move = isActive ? inputController.getMove() : { x: 0, y: 0 };
    let worldMove = toCameraRelativeMove(move, playerRuntime.cameraYaw);

    // A tapped treasure steers until the child reaches it, the player takes over,
    // or the route turns out to be blocked. There is no path-finding here, so a
    // walk that stops making progress is abandoned rather than ground into a wall.
    const errand = gatherRuntime.activeFetch();
    let autoSteering = false;
    if (errand) {
      const reach = Math.hypot(errand.target.x - translation.x, errand.target.z - translation.z);
      errand.elapsed += delta;
      if (reach < errand.closest - 0.03) {
        errand.closest = reach;
        errand.stalledFor = 0;
      } else {
        errand.stalledFor += delta;
      }

      const abandoned =
        !isActive ||
        Math.hypot(move.x, move.y) > 0.12 ||
        reach <= MATERIAL_GATHER_DISTANCE ||
        errand.stalledFor > FETCH_STALL_SECONDS ||
        errand.elapsed > FETCH_TIMEOUT_SECONDS ||
        !gameState.worldMaterials.some((item) => item.instanceId === errand.instanceId);

      if (abandoned) {
        gatherRuntime.cancelFetch();
      } else {
        worldMove = { x: (errand.target.x - translation.x) / reach, z: (errand.target.z - translation.z) / reach };
        autoSteering = true;
      }
    }

    const isGrounded = translation.y <= PLAYER_GROUNDED_HEIGHT && Math.abs(velocity.y) < 0.8;
    const control = isGrounded ? 1 : PLAYER_AIR_CONTROL;

    rigidBody.setLinvel(
      {
        x: worldMove.x * PLAYER_MOVE_SPEED * control,
        y: velocity.y,
        z: worldMove.z * PLAYER_MOVE_SPEED * control,
      },
      true,
    );

    if (isActive && inputController.consumeJump() && isGrounded) {
      rigidBody.setLinvel({ x: velocity.x, y: PLAYER_JUMP_VELOCITY, z: velocity.z }, true);
    } else if (!isActive) {
      inputController.consumeJump();
    }

    const moving = Math.hypot(worldMove.x, worldMove.z) > 0.1;
    if (moving) playerRuntime.heading = Math.atan2(worldMove.x, worldMove.z);
    if (model.current) {
      const turnDelta = MathUtils.euclideanModulo(
        playerRuntime.heading - model.current.rotation.y + Math.PI,
        Math.PI * 2,
      ) - Math.PI;
      model.current.rotation.y += turnDelta * (1 - Math.exp(-12 * delta));
      stride.current += delta * (moving ? 10 : 2.5);
      const swing = Math.sin(stride.current) * (moving ? 0.48 : 0.05);
      const leftArm = model.current.getObjectByName("left-arm");
      const rightArm = model.current.getObjectByName("right-arm");
      const leftLeg = model.current.getObjectByName("left-leg");
      const rightLeg = model.current.getObjectByName("right-leg");
      const bodyBob = model.current.getObjectByName("body-bob");
      const scarfTail = model.current.getObjectByName("scarf-tail");
      if (leftArm) leftArm.rotation.x = swing;
      if (rightArm) rightArm.rotation.x = -swing;
      if (leftLeg) leftLeg.rotation.x = -swing * 0.55;
      if (rightLeg) rightLeg.rotation.x = swing * 0.55;
      if (bodyBob) bodyBob.position.y = Math.abs(Math.sin(stride.current * 2)) * (moving ? 0.025 : 0.008);
      if (scarfTail) scarfTail.rotation.z = -0.08 + Math.sin(stride.current * 0.75) * (moving ? 0.11 : 0.035);
    }

    playerRuntime.position.set(translation.x, translation.y, translation.z);
    playerRuntime.moving = moving;
    playerRuntime.autoSteering = autoSteering;
    stateSyncTime.current += delta;
    if (stateSyncTime.current > 0.2) {
      gameState.setPlayerPosition([translation.x, translation.y, translation.z]);
      stateSyncTime.current = 0;
    }

    // The frame loop owns the gather clock: it starts flights, advances them, and
    // commits each one to the store when it lands. `WorldMaterials` only reads.
    for (const instanceId of gatherRuntime.advanceGathers(delta)) {
      if (gameState.collectMaterial(instanceId)) playPickupSound();
    }

    if (isActive) {
      startNearbyGathers([translation.x, translation.y, translation.z]);
      const target = findInteractionTarget([translation.x, translation.y, translation.z]);
      gameState.setInteractionTarget(target);
      if (inputController.consumeInteract() && target) gameState.openBuilder();
    } else {
      inputController.consumeInteract();
    }
  });

  return (
    <RigidBody
      ref={body}
      position={[...PLAYER_START_POSITION]}
      colliders={false}
      enabledRotations={[false, false, false]}
      linearDamping={4}
      canSleep={false}
      ccd
      name="player"
    >
      <CapsuleCollider args={[0.32, 0.24]} position={[0, 0.58, 0]} friction={0.2} />
      <group scale={PLAYER_MODEL_SCALE}>
        <ChildModel ref={model} />
      </group>
    </RigidBody>
  );
}
