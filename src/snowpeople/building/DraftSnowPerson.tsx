import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { BUILD_SITE_POSITION, SNOWPERSON_DRAFT_SCALE } from "../../game/constants";
import { useGameStore } from "../../game/state/gameStore";
import { SnowPersonModel } from "../SnowPersonModel";

export function DraftSnowPerson() {
  const draft = useGameStore((state) => state.snowDraft);
  const group = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (!group.current) return;
    group.current.rotation.y = Math.sin(clock.elapsedTime * 0.5) * 0.08;
    group.current.position.y = 0.1 + Math.sin(clock.elapsedTime * 1.7) * 0.012;
  });

  if (draft.snowLayers === 0) return null;

  return (
    <group
      ref={group}
      position={[BUILD_SITE_POSITION[0], 0.1, BUILD_SITE_POSITION[2]]}
      scale={SNOWPERSON_DRAFT_SCALE}
    >
      <SnowPersonModel loadout={draft.loadout} snowLayers={draft.snowLayers} />
    </group>
  );
}
