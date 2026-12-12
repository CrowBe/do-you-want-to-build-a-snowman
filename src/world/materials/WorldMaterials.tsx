import { useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { MathUtils, Vector3, type Group, type Material } from "three";
import {
  MATERIAL_ARRIVE_SECONDS,
  MATERIAL_GLOW_FAR,
  MATERIAL_GLOW_NEAR,
} from "../../game/constants";
import { useGameStore } from "../../game/state/gameStore";
import type { WorldMaterial } from "../../game/types";
import { playerRuntime } from "../../player/playerRuntime";
import { shapes, surfaces } from "../../engine";
import { getMaterial } from "../../snowpeople/materials/materialDefinitions";
import { gatherRuntime } from "./gatherRuntime";
import { MaterialSpawner } from "./MaterialSpawner";
import { getRestPose } from "./restPoses";
import { MaterialShape } from "./MaterialShape";

/** A tap that travelled further than this was somebody moving the camera. */
const TAP_SLOP_PIXELS = 14;
/** Where a gathered treasure lands, relative to the child's feet. */
const HAND_HEIGHT = 0.78;
/** Disturbed snow, not a saucer: the scuff stays faint enough to read as texture. */
const NEST_OPACITY = 0.55;

const handTarget = new Vector3();

interface OpacityMaterial extends Material {
  opacity: number;
}

/**
 * A treasure lying in the village.
 *
 * At rest it does what a dropped thing does: it sits on its surface, in the pose
 * `restPoses` gives it, pressed into a scuff of snow. The glow and the little
 * lift only fade in as the child approaches, so the village reads as a place
 * with things in it rather than a field of hovering collectibles — and a tap
 * still works from across the square.
 */
function MaterialPickup({ item }: { item: WorldMaterial }) {
  const first = useGameStore(state => state.snowPeople.length === 0) && item.definitionId === "carrot";
  const carried = useRef<Group>(null);
  const sparkles = useRef<Group>(null);
  // Treasures the village put out mid-run push themselves up out of the snow;
  // the opening kit is already lying there and starts settled.
  const settled = useRef(item.arrivedAt === undefined ? 1 : 0);
  const nestMaterial = useRef<OpacityMaterial>(null);
  const glowMaterial = useRef<OpacityMaterial>(null);

  const definition = getMaterial(item.definitionId);
  const pose = getRestPose(definition.model);
  const surfaceY = item.position[1];
  const restY = surfaceY + pose.lift;
  const nest = item.surface === "snow" ? pose.nest : 0;
  const phase = item.rotation * 2.4;
  const restPoint = useMemo(
    () => new Vector3(item.position[0], restY, item.position[2]),
    [item.position, restY],
  );

  useFrame(({ clock }, delta) => {
    const group = carried.current;
    if (!group) return;
    const progress = gatherRuntime.gatherProgress(item.instanceId);
    const time = clock.elapsedTime;

    if (progress === null) {
      if (settled.current < 1) {
        settled.current = Math.min(1, settled.current + delta / MATERIAL_ARRIVE_SECONDS);
      }
      const arrival = settled.current;
      // Eased, with a little overshoot, so it lands rather than blinks in.
      const pop = arrival >= 1
        ? 1
        : arrival * arrival * (3 - 2 * arrival) * (1 + Math.sin(Math.PI * arrival) * 0.22);
      const nearness = 1 - MathUtils.smoothstep(
        playerRuntime.position.distanceTo(restPoint),
        MATERIAL_GLOW_NEAR,
        MATERIAL_GLOW_FAR,
      );
      // Dead still at a distance; a breath of life once she is close enough to see it.
      group.position.set(
        restPoint.x,
        restY + nearness * (0.045 + Math.sin(time * 2.2 + phase) * 0.014),
        restPoint.z,
      );
      group.rotation.y = Math.sin(time * 1.6 + phase) * 0.07 * nearness;
      group.scale.setScalar(first ? 1.85 + Math.sin(time * 4) * 0.15 : pop);
      if (first) {
        group.position.y += 0.42 + Math.sin(time * 4) * 0.1;
        group.rotation.x = 0.55 + Math.sin(time * 2) * 0.12;
      }
      if (sparkles.current) sparkles.current.scale.setScalar(Math.max(nearness, 1 - arrival));
      if (nestMaterial.current) nestMaterial.current.opacity = NEST_OPACITY * arrival;
      if (glowMaterial.current) glowMaterial.current.opacity = (0.07 + nearness * 0.5) * arrival;
      return;
    }

    // Gathering: an arc out of the snow into the child's hands, shrinking as it goes.
    const eased = progress * progress * (3 - 2 * progress);
    handTarget.set(playerRuntime.position.x, playerRuntime.position.y + HAND_HEIGHT, playerRuntime.position.z);
    group.position.lerpVectors(restPoint, handTarget, eased);
    group.position.y += Math.sin(Math.PI * progress) * 0.8;
    group.rotation.y = progress * 7;
    group.scale.setScalar(1 - eased * 0.55);
    if (sparkles.current) sparkles.current.scale.setScalar(1);
    if (nestMaterial.current) nestMaterial.current.opacity = NEST_OPACITY * (1 - progress);
    if (glowMaterial.current) glowMaterial.current.opacity = 0.5 * (1 - progress);
  });

  const onTap = (event: ThreeEvent<MouseEvent>) => {
    if (event.delta > TAP_SLOP_PIXELS || useGameStore.getState().mode !== "exploring") return;
    event.stopPropagation();
    if (gatherRuntime.isGathering(item.instanceId)) return;
    gatherRuntime.requestFetch(item.instanceId, restPoint);
  };

  return (
    <group>
      {/* Ground marks stay behind while the treasure lifts away. */}
      <group position={[item.position[0], surfaceY, item.position[2]]} rotation={[0, item.rotation, 0]}>
        {/* The scuff and the glow ring are faded per treasure by the frame
            callback above, so both materials have to stay private — written as
            JSX rather than taken from `surfaces`. Shared, every treasure in the
            village would brighten as the child neared any one of them. */}
        {nest > 0 ? (
          <mesh
            position={[0, -0.014, 0]}
            scale={[nest * 1.15, 0.045, nest * 0.9]}
            receiveShadow
            geometry={shapes.sphere(1, 14, 8)}
          >
            <meshStandardMaterial ref={nestMaterial} color="#dbe7f1" roughness={1} transparent opacity={NEST_OPACITY} />
          </mesh>
        ) : null}
        <mesh position={[0, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={shapes.ring(0.3, 0.46, 28)}>
          <meshBasicMaterial ref={glowMaterial} color="#dff7ff" transparent opacity={0.07} depthWrite={false} />
        </mesh>
      </group>

      <group ref={carried} position={[restPoint.x, restY, restPoint.z]}>
        <group rotation={[0, item.rotation, 0]}>
          <group rotation={[...pose.rotation]}>
            <MaterialShape model={definition.model} color={definition.color} accent={definition.accent} context="rest" />
          </group>
        </group>
        {/* Frost glints, only once she is near enough for them to be a hint. */}
        <group ref={sparkles} scale={0}>
          {[
            [-0.26, 0.3, 0.07, 0.04],
            [0.24, 0.16, -0.1, 0.03],
            [0.09, 0.42, 0.03, 0.024],
          ].map(([x, y, z, size], index) => (
            <mesh
              key={index}
              position={[x, y, z]}
              rotation={[0, index * 0.8, Math.PI / 4]}
              scale={[0.48, 1.45, 0.48]}
              geometry={shapes.octahedron(size, 0)}
              material={surfaces.basic({
                color: index % 2 ? definition.accent : "#ffffff",
                transparent: true,
                opacity: 0.86,
                depthWrite: false,
              })}
            />
          ))}
        </group>
      </group>

      {/* Generous invisible tap target: small treasures still need a thumb-sized hit area. */}
      <mesh
        position={[restPoint.x, restY + (first ? 0.53 : 0.14), restPoint.z]}
        onClick={onTap}
        geometry={shapes.sphere(first ? 0.94 : 0.6, 10, 8)}
        material={surfaces.basic({ transparent: true, opacity: 0, depthWrite: false })}
      />
    </group>
  );
}

export function WorldMaterials() {
  const materials = useGameStore((state) => state.worldMaterials);
  const revealedSegments = useGameStore((state) => state.revealedSegments);
  return (
    <>
      {/* One clock for every treasure the village has yet to put out. */}
      <MaterialSpawner />
      {materials.map((item) => {
        const definition = getMaterial(item.definitionId);
        if (
          definition.requiresSegment &&
          !revealedSegments.some((segment) => segment.id === definition.requiresSegment)
        ) return null;
        return <MaterialPickup key={item.instanceId} item={item} />;
      })}
    </>
  );
}
