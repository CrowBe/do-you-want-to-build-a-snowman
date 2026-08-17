import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, Vector3 } from "three";
import type { Group } from "three";
import { SNOWPERSON_REVEAL_SECONDS, SNOWPERSON_WORLD_SCALE } from "../game/constants";
import type { SnowPersonState } from "../game/types";
import { useGameStore } from "../game/state/gameStore";
import { playUnlockSound } from "../audio/gameAudio";
import { routeLength } from "../world/village/trailPath";
import { trailRuntime } from "../world/village/trailRuntime";
import { SnowPersonModel } from "./SnowPersonModel";

const waypoint = new Vector3();
const settledScale = new Vector3(
  SNOWPERSON_WORLD_SCALE,
  SNOWPERSON_WORLD_SCALE,
  SNOWPERSON_WORLD_SCALE,
);

/** Close enough to a waypoint to turn for the next one. */
const WAYPOINT_REACHED = 0.3;
/** Close enough to the end of the road to stop and call it home. */
const ARRIVED = 0.35;

function SnowPersonActor({ snowPerson }: { snowPerson: SnowPersonState }) {
  const group = useRef<Group>(null);
  const leg = useRef(0);
  const walked = useRef(0);
  const arrived = useRef(false);
  const revealVillageSegment = useGameStore((state) => state.revealVillageSegment);

  const { route, segmentId } = snowPerson.personality;
  const total = useMemo(() => routeLength(snowPerson.position, route), [route, snowPerson.position]);

  useFrame(({ clock }, delta) => {
    if (!group.current) return;
    const age = (performance.now() - snowPerson.createdAt) / 1000;
    if (age < SNOWPERSON_REVEAL_SECONDS) {
      const reveal = Math.min(1, age / 0.65);
      const overshoot = 1 + Math.sin(reveal * Math.PI) * 0.22;
      group.current.scale.setScalar(Math.max(0.01, reveal * overshoot * SNOWPERSON_WORLD_SCALE));
      group.current.rotation.y += delta * (3.2 + snowPerson.personality.enthusiasm);
      group.current.position.y = 0.1 + Math.sin(age * 9) * 0.08 * (1 - reveal);
      return;
    }

    group.current.scale.lerp(settledScale, 1 - Math.exp(-8 * delta));

    // Walk the authored line waypoint by waypoint. The trail opens against the
    // same line, so the path always appears exactly where the feet went.
    const target = route[Math.min(leg.current, route.length - 1)];
    waypoint.set(target[0], group.current.position.y, target[2]);
    const distance = group.current.position.distanceTo(waypoint);
    const last = leg.current >= route.length - 1;

    if (distance > (last ? ARRIVED : WAYPOINT_REACHED)) {
      const heading = Math.atan2(
        waypoint.x - group.current.position.x,
        waypoint.z - group.current.position.z,
      );
      group.current.rotation.y = MathUtils.damp(group.current.rotation.y, heading, 5, delta);
      const step = Math.min(distance, snowPerson.personality.walkSpeed * delta);
      group.current.position.x += Math.sin(heading) * step;
      group.current.position.z += Math.cos(heading) * step;
      walked.current += step;
      if (segmentId && total > 0) trailRuntime.advance(segmentId, walked.current / total);
    } else if (!last) {
      leg.current += 1;
    } else {
      if (!arrived.current) {
        arrived.current = true;
        if (segmentId) {
          trailRuntime.advance(segmentId, 1);
          if (revealVillageSegment(segmentId, snowPerson.id)) playUnlockSound();
        }
      }
      group.current.rotation.y += Math.sin(clock.elapsedTime * 0.6 + snowPerson.id.length) * delta * 0.12;
    }

    group.current.position.y = 0.1 + Math.abs(Math.sin(clock.elapsedTime * 3.8 * snowPerson.personality.enthusiasm)) * snowPerson.personality.bounce;
  });

  return (
    <group ref={group} position={[...snowPerson.position]} scale={0.01}>
      <SnowPersonModel loadout={snowPerson.loadout} />
    </group>
  );
}

export function SnowPeople() {
  const snowPeople = useGameStore((state) => state.snowPeople);
  return snowPeople.map((snowPerson) => <SnowPersonActor key={snowPerson.id} snowPerson={snowPerson} />);
}
