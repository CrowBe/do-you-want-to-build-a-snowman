import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { Color, MathUtils, Object3D, type Group, type InstancedMesh } from "three";
import { BUILD_SITE_POSITION } from "../../game/constants";
import type { Vec3, VillageSegmentId } from "../../game/types";
import { useGameStore } from "../../game/state/gameStore";
import { usePooledLight } from "../../rendering/PointLightPool";
import { shapes, surfaces } from "../../rendering/sharedSurfaces";
import { Glow, LanternPost } from "./segmentKit";
import { VILLAGE_SEGMENTS, type VillageSegmentDefinition } from "./segmentDefinitions";
import { TRAIL_HALF_WIDTH, routeLength, sampleTrail, trailSteps } from "./trailPath";
import { trailRuntime } from "./trailRuntime";

/**
 * The path a friend opens on their way to somewhere new.
 *
 * The reveal used to be a single moment at the far edge: the friend walked off,
 * and a finished place appeared. The interesting half of that journey was
 * invisible. Now the ground opens behind them the whole way — packed snow
 * pressing itself flat, banks parting to either side, lanterns catching light
 * one by one as the frontier passes — and the boundary gate swings wide when
 * they reach it, so the child can follow them out rather than watch from home.
 *
 * Every piece here is driven from one number: how far along the route the
 * friend has walked, read from `trailRuntime` each frame. Nothing re-renders.
 */

const dummy = new Object3D();
const plateColors = ["#e8e2d4", "#ded9cd", "#e4dfd2", "#d8d2c4"].map((color) => new Color(color));
const bankColors = ["#eef4f9", "#e7eff7", "#f2f7fb"].map((color) => new Color(color));

/** How much of the path is already flat by the time the frontier reaches it. */
const PLATE_LEAD = 1.1;
/** Distance over which one plate presses itself into the snow. */
const PLATE_RISE = 1.6;

const easeOut = (value: number) => 1 - (1 - value) ** 3;

/** Everything about a trail that only depends on its authored route. */
const buildTrail = (segment: VillageSegmentDefinition) => {
  const start: Vec3 = [BUILD_SITE_POSITION[0], 0.1, BUILD_SITE_POSITION[2]];
  const total = routeLength(start, segment.route);

  const origin = segment.trailFrom === undefined ? start : segment.route[segment.trailFrom];
  const tail = segment.trailFrom === undefined
    ? segment.route
    : segment.route.slice(segment.trailFrom + 1);
  // Distance already walked by the time this trail's own ground begins.
  const offset = segment.trailFrom === undefined
    ? 0
    : routeLength(start, segment.route.slice(0, segment.trailFrom + 1));

  const samples = sampleTrail(origin, tail);
  const span = samples.at(-1)?.travelled || 1;
  const steps = trailSteps(origin, tail);

  // Where along this trail the boundary gate stands, so the arch opens as the
  // friend actually passes through it rather than on a guessed timer.
  const gatePoint = segment.gate.position;
  const nearestGate = samples.reduce(
    (best, sample) => {
      const reach = Math.hypot(sample.position[0] - gatePoint[0], sample.position[2] - gatePoint[2]);
      return reach < best.reach ? { reach, travelled: sample.travelled } : best;
    },
    { reach: Infinity, travelled: 0 },
  );

  // Lamps alternate sides down the trail rather than standing in pairs: half as
  // many posts, and the lane reads as wandering rather than as an avenue. None
  // go in the first stretch, where five trails leave one snow circle and the
  // village has its own lamps already.
  const lanterns = samples
    .filter((sample, index) => index >= 6 && index % 13 === 0)
    .map((sample, order) => {
      const side = order % 2 === 0 ? 1 : -1;
      return {
        position: [
          sample.position[0] + sample.side[0] * side * (TRAIL_HALF_WIDTH + 0.5),
          sample.position[1] - 0.02,
          sample.position[2] + sample.side[1] * side * (TRAIL_HALF_WIDTH + 0.5),
        ] as [number, number, number],
        travelled: sample.travelled,
      };
    });

  return {
    samples,
    steps,
    lanterns,
    span,
    /** Maps route-walked fraction onto this trail's own 0..1 frontier. */
    frontierAt: (walked: number) => MathUtils.clamp((walked * total - offset) / span, 0, 1.4),
    gateAt: nearestGate.travelled / span,
  };
};

/** One lamp, dark until the path reaches it. */
function TrailLantern({
  position,
  at,
  color,
  frontier,
}: {
  position: [number, number, number];
  at: number;
  color: string;
  frontier: () => number;
}) {
  const group = useRef<Group>(null);
  const lamp = usePooledLight({ color, intensity: 0, distance: 5.4 });

  useFrame(() => {
    if (!group.current) return;
    const lit = MathUtils.clamp((frontier() - at) / 0.06, 0, 1);
    const eased = easeOut(lit);
    group.current.scale.setScalar(Math.max(0.001, eased));
    group.current.visible = lit > 0;
    // The lamp flares as it catches, then settles to a steady glow. A dark lamp
    // asks the pool for nothing, so the lights follow the frontier down the path.
    if (lamp.claim.current) {
      lamp.claim.current.intensity = eased * (2.2 + Math.sin(lit * Math.PI) * 3.4);
    }
  });

  return (
    <group ref={group} position={position} scale={0.001} visible={false}>
      <LanternPost color={color} height={1.28} light={false} />
      <object3D ref={lamp.anchor} position={[0, 1.2, 0]} />
    </group>
  );
}

/**
 * The archway in the boundary wall. It pushes up out of the snow as the friend
 * arrives at it, which is the moment the village stops being a closed box.
 */
function TrailGate({
  segment,
  at,
  frontier,
}: {
  segment: VillageSegmentDefinition;
  at: number;
  frontier: () => number;
}) {
  const group = useRef<Group>(null);
  const banner = useRef<Group>(null);
  const lamp = usePooledLight({ color: segment.glow, intensity: 0, distance: 7 });

  useFrame(({ clock }) => {
    if (!group.current) return;
    const open = MathUtils.clamp((frontier() - at + 0.08) / 0.16, 0, 1);
    const eased = easeOut(open);
    group.current.visible = open > 0;
    group.current.scale.set(0.7 + eased * 0.3, Math.max(0.001, eased), 0.7 + eased * 0.3);
    group.current.position.y = (1 - eased) * -1.6;
    if (banner.current) banner.current.rotation.z = Math.sin(clock.elapsedTime * 1.3) * 0.06 * eased;
    // The gate lamp comes up with the arch rather than lighting an empty gap.
    if (lamp.claim.current) lamp.claim.current.intensity = eased * 3.4;
  });

  // Narrow enough to read as a doorway. A lintel stretched across the full
  // width of the gap just looks like a felled tree lying in the snow.
  const span = Math.min((segment.gate.to - segment.gate.from) / 2, 1.7);

  return (
    <group
      ref={group}
      position={[segment.gate.position[0], 0, segment.gate.position[2]]}
      rotation={[0, segment.gate.rotation, 0]}
      visible={false}
    >
      {[-1, 1].map((side) => (
        <group key={side} position={[side * span, 0, 0]}>
          {/* Snow heaped and packed into a pillar, with a cairn stone at its foot. */}
          <mesh
            position={[0, 1.02, 0]}
            scale={[0.44, 1, 0.44]}
            castShadow
            receiveShadow
            geometry={shapes.cylinder(0.58, 0.92, 2.04, 9)}
            material={surfaces.standard({ color: "#eef4f9", roughness: 1, flatShading: true })}
          />
          <mesh
            position={[0, 2.1, 0]}
            scale={[0.48, 0.36, 0.48]}
            castShadow
            geometry={shapes.sphere(0.6, 12, 8)}
            material={surfaces.standard({ color: "#f6faff", roughness: 1 })}
          />
          <mesh
            position={[side * 0.24, 0.22, 0.3]}
            rotation={[0.3, side * 0.6, 0.2]}
            scale={[0.3, 0.24, 0.26]}
            castShadow
            geometry={shapes.dodecahedron(1, 0)}
            material={surfaces.standard({ color: "#a8a79c", roughness: 1 })}
          />
          {/* Frosted greenery bundled where the arch springs off the pillar. */}
          <mesh
            position={[-side * 0.14, 2.02, 0.08]}
            scale={[0.26, 0.2, 0.22]}
            castShadow
            geometry={shapes.dodecahedron(1, 0)}
            material={surfaces.standard({ color: "#3d7360", roughness: 0.95, flatShading: true })}
          />
        </group>
      ))}

      {/* A bowed timber arch between the pillars, snow lying along its back. */}
      <group ref={banner} position={[0, 2.02, 0]}>
        <mesh
          scale={[1, 0.5, 1]}
          castShadow
          geometry={shapes.torus(span, 0.085, 7, 22, Math.PI)}
          material={surfaces.standard({ color: "#77563c", roughness: 0.95 })}
        />
        <mesh
          position={[0, 0.06, 0]}
          scale={[1, 0.5, 0.55]}
          geometry={shapes.torus(span, 0.08, 6, 20, Math.PI)}
          material={surfaces.standard({ color: "#eef4f9", roughness: 1 })}
        />
        {/* Lantern hung from the crown of the arch. */}
        <mesh
          position={[0, span * 0.5 - 0.28, 0]}
          castShadow
          geometry={shapes.cylinder(0.016, 0.016, 0.3, 5)}
          material={surfaces.standard({ color: "#5c4a3a", roughness: 1 })}
        />
        <mesh
          position={[0, span * 0.5 - 0.62, 0]}
          castShadow
          geometry={shapes.box(0.32, 0.4, 0.32)}
          material={surfaces.standard({
            color: segment.glow,
            emissive: segment.glow,
            emissiveIntensity: 2.3,
            roughness: 0.4,
          })}
        />
        <mesh
          position={[0, span * 0.5 - 0.37, 0]}
          rotation={[0, Math.PI / 4, 0]}
          castShadow
          geometry={shapes.cone(0.28, 0.22, 4)}
          material={surfaces.standard({ color: "#31576a", roughness: 0.8 })}
        />
        <Glow position={[0, span * 0.5 - 0.62, 0]} color={segment.glow} scale={2.2} opacity={0.6} />
        <object3D ref={lamp.anchor} position={[0, span * 0.5 - 0.8, 0]} />
      </group>
    </group>
  );
}

/** Frost kicking up where the path is being pressed open. */
function TrailSparkles({
  samples,
  frontier,
  color,
}: {
  samples: ReturnType<typeof buildTrail>["samples"];
  frontier: () => number;
  color: string;
}) {
  const group = useRef<Group>(null);

  useFrame(({ clock }) => {
    const motes = group.current;
    if (!motes) return;
    const at = frontier();
    if (at <= 0 || at >= 1) {
      motes.visible = false;
      return;
    }
    motes.visible = true;
    const sample = samples[Math.min(samples.length - 1, Math.floor(at * (samples.length - 1)))];
    motes.position.set(sample.position[0], sample.position[1], sample.position[2]);

    const time = clock.elapsedTime;
    motes.children.forEach((mote, index) => {
      const life = (time * 1.4 + index * 0.29) % 1;
      mote.position.set(
        Math.sin(index * 2.7 + time) * 0.5 * life,
        life * 1.05,
        Math.cos(index * 1.9 + time * 1.3) * 0.5 * life,
      );
      const size = (1 - life) * 0.075;
      mote.scale.setScalar(Math.max(0.001, size));
      mote.rotation.set(time * 2, time * 1.4 + index, 0);
    });
  });

  return (
    <group ref={group} visible={false}>
      {Array.from({ length: 12 }, (_, index) => (
        <mesh
          key={index}
          geometry={shapes.octahedron(1, 0)}
          material={surfaces.basic({
            color: index % 3 ? "#ffffff" : color,
            transparent: true,
            opacity: 0.9,
            depthWrite: false,
            fog: false,
            toneMapped: false,
          })}
        />
      ))}
    </group>
  );
}

function SegmentTrail({ segmentId, settled }: { segmentId: VillageSegmentId; settled: boolean }) {
  const segment = VILLAGE_SEGMENTS[segmentId];
  const trail = useMemo(() => buildTrail(segment), [segment]);
  const plates = useRef<InstancedMesh>(null);
  const banks = useRef<InstancedMesh>(null);
  const finished = useRef(false);
  const [openSteps, setOpenSteps] = useState(() => (settled ? trail.steps.length : 0));

  // An instanced mesh renders once with identity matrices before the first
  // frame callback, which would drop a pile of unit-sized plates on the world
  // origin for a frame. Collapse them before anything is drawn.
  //
  // Instance colours are written here too, once: they are picked from a fixed
  // list per index and never change, so re-uploading them every frame — which
  // is what the frame callback used to do — bought nothing at all.
  useLayoutEffect(() => {
    dummy.scale.setScalar(0);
    dummy.updateMatrix();
    for (const mesh of [plates.current, banks.current]) {
      if (!mesh) continue;
      for (let index = 0; index < mesh.count; index += 1) mesh.setMatrixAt(index, dummy.matrix);
      mesh.instanceMatrix.needsUpdate = true;
    }
    const plateMesh = plates.current;
    const bankMesh = banks.current;
    if (plateMesh) {
      for (let index = 0; index < plateMesh.count; index += 1) {
        plateMesh.setColorAt(index, plateColors[index % plateColors.length]);
      }
      if (plateMesh.instanceColor) plateMesh.instanceColor.needsUpdate = true;
    }
    if (bankMesh) {
      for (let slot = 0; slot < bankMesh.count; slot += 1) {
        bankMesh.setColorAt(slot, bankColors[slot % bankColors.length]);
      }
      if (bankMesh.instanceColor) bankMesh.instanceColor.needsUpdate = true;
    }
  }, []);

  const frontier = () => (settled ? 1 : trail.frontierAt(trailRuntime.progress(segmentId)));

  useFrame(() => {
    // A finished path never moves again, and every trail behind an already-open
    // place is finished on its first frame. Leaving before any of the work below
    // is what keeps five settled trails off the frame budget for the rest of
    // the session.
    if (finished.current) return;

    const plateMesh = plates.current;
    const bankMesh = banks.current;
    if (!plateMesh || !bankMesh) return;

    const at = frontier();
    let walkable = 0;
    for (const step of trail.steps) if (at >= step.opensAt - 0.02) walkable += 1;
    if (walkable !== openSteps) setOpenSteps(walkable);

    const head = at * trail.span;

    trail.samples.forEach((sample, index) => {
      const local = MathUtils.clamp((head - sample.travelled + PLATE_LEAD) / PLATE_RISE, 0, 1);
      const eased = easeOut(local);
      const wobble = ((index * 37) % 11) * 0.09;

      // Plates overlap along the walk so the surface is continuous, and sit a
      // touch wider than the banks are pushed, so there is a path to see.
      dummy.position.set(sample.position[0], sample.position[1] - (1 - eased) * 0.12, sample.position[2]);
      dummy.rotation.set(0, sample.angle + wobble * 0.5, 0);
      dummy.scale.set(
        eased * (TRAIL_HALF_WIDTH + 0.04 + (index % 3) * 0.04),
        eased * 0.05,
        eased * (0.42 + (index % 4) * 0.04),
      );
      dummy.updateMatrix();
      plateMesh.setMatrixAt(index, dummy.matrix);

      // Snow shouldered aside: low ridges lying *along* the path, not balls
      // rolled into it. Getting these axes the wrong way round turns a lane
      // into a row of snowmen.
      [-1, 1].forEach((side) => {
        const push = TRAIL_HALF_WIDTH + 0.2 + eased * 0.1;
        dummy.position.set(
          sample.position[0] + sample.side[0] * side * push,
          sample.position[1] - 0.05,
          sample.position[2] + sample.side[1] * side * push,
        );
        dummy.rotation.set(0, sample.angle + wobble * 0.3, 0);
        const along = eased * (0.5 + ((index * 13) % 7) * 0.03);
        dummy.scale.set(eased * 0.26, eased * (0.12 + ((index * 7) % 5) * 0.014), along);
        dummy.updateMatrix();
        const slot = index * 2 + (side > 0 ? 1 : 0);
        bankMesh.setMatrixAt(slot, dummy.matrix);
      });
    });

    plateMesh.instanceMatrix.needsUpdate = true;
    bankMesh.instanceMatrix.needsUpdate = true;
    if (at >= 1) finished.current = true;
  });

  return (
    <group>
      <instancedMesh
        ref={plates}
        args={[shapes.cylinder(1, 1, 1, 9), surfaces.standard({ roughness: 1 }), trail.samples.length]}
        receiveShadow
      />
      <instancedMesh
        ref={banks}
        args={[shapes.sphere(1, 10, 7), surfaces.standard({ roughness: 0.98 }), trail.samples.length * 2]}
        castShadow
        receiveShadow
      />

      {trail.lanterns.map((lantern, index) => (
        <TrailLantern
          key={index}
          position={lantern.position}
          at={lantern.travelled / trail.span}
          color={segment.glow}
          frontier={frontier}
        />
      ))}

      <TrailGate segment={segment} at={trail.gateAt} frontier={frontier} />
      <TrailSparkles samples={trail.samples} frontier={frontier} color={segment.glow} />

      {/* The lane's own ground, laid one leg at a time behind the friend. The
          world floor already reaches this far, so this is no longer what stops
          her falling out of the world — it is the packed surface of the path
          itself, with the friction that goes with it. */}
      <RigidBody type="fixed" colliders={false}>
        {trail.steps.slice(0, openSteps).map((step, index) => (
          <CuboidCollider
            key={index}
            args={[TRAIL_HALF_WIDTH + 0.5, 0.5, step.half]}
            position={step.position}
            rotation={[0, step.rotation, 0]}
            friction={0.8}
          />
        ))}
      </RigidBody>
    </group>
  );
}

/**
 * Every trail that should exist right now: one for each place already open, and
 * one for each place a friend is currently walking towards.
 */
export function SegmentTrails() {
  const revealedSegments = useGameStore((state) => state.revealedSegments);
  const snowPeople = useGameStore((state) => state.snowPeople);

  const revealed = revealedSegments.map((segment) => segment.id);
  const walking = [
    ...new Set(
      snowPeople
        .map((snowPerson) => snowPerson.personality.segmentId)
        .filter((id): id is VillageSegmentId => id !== null && !revealed.includes(id)),
    ),
  ];

  return (
    <group>
      {revealed.map((id) => <SegmentTrail key={id} segmentId={id} settled />)}
      {walking.map((id) => <SegmentTrail key={id} segmentId={id} settled={false} />)}
    </group>
  );
}

/** The segments a friend is on their way to, for opening boundary gates early. */
export const useOpeningSegments = () => {
  const revealedSegments = useGameStore((state) => state.revealedSegments);
  const snowPeople = useGameStore((state) => state.snowPeople);
  const revealed = revealedSegments.map((segment) => segment.id);
  return [
    ...new Set(
      snowPeople
        .map((snowPerson) => snowPerson.personality.segmentId)
        .filter((id): id is VillageSegmentId => id !== null && !revealed.includes(id)),
    ),
  ];
};
