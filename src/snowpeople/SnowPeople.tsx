import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, Vector3 } from "three";
import type { Group } from "three";
import { SNOWPERSON_REVEAL_SECONDS, SNOWPERSON_WORLD_SCALE } from "../game/constants";
import type { SnowPersonState } from "../game/types";
import { useGameStore } from "../game/state/gameStore";
import { playUnlockSound } from "../audio/gameAudio";
import { SnowPersonModel } from "./SnowPersonModel";

const destination = new Vector3();
const settledScale = new Vector3(
  SNOWPERSON_WORLD_SCALE,
  SNOWPERSON_WORLD_SCALE,
  SNOWPERSON_WORLD_SCALE,
);

function SnowPersonActor({ snowPerson }: { snowPerson: SnowPersonState }) {
  const group = useRef<Group>(null);
  const arrived = useRef(false);
  const revealVillageSegment = useGameStore((state) => state.revealVillageSegment);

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
    destination.set(...snowPerson.personality.destination);
    const distance = group.current.position.distanceTo(destination);
    if (distance > 0.35) {
      const heading = Math.atan2(
        destination.x - group.current.position.x,
        destination.z - group.current.position.z,
      );
      group.current.rotation.y = MathUtils.damp(group.current.rotation.y, heading, 5, delta);
      const step = Math.min(distance, snowPerson.personality.walkSpeed * delta);
      group.current.position.x += Math.sin(heading) * step;
      group.current.position.z += Math.cos(heading) * step;
    } else {
      if (!arrived.current) {
        arrived.current = true;
        if (revealVillageSegment(snowPerson.personality.segmentId, snowPerson.id)) {
          playUnlockSound();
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
