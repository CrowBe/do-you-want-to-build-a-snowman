import { useEffect } from "react";
import { SkateTrails } from "../player/SkateTrails";
import { useGameStore } from "../game/state/gameStore";
import { PhysicsWorld, Stage } from "../engine";
import { Player } from "../player/Player";
import { Pip } from "../player/Pip";
import { AdventureCamera, TapSnow } from "./AdventureCamera";
import { SnowPeople } from "../snowpeople/SnowPeople";
import { DraftSnowPerson } from "../snowpeople/building/DraftSnowPerson";
import { Village } from "../world/village/Village";
import { WorldMaterials } from "../world/materials/WorldMaterials";
import { Atmosphere } from "./Atmosphere";
import { VILLAGE_PHYSICS, WINTER_DUSK } from "./villageStage";

/**
 * The village, hung on the harness.
 *
 * Everything about *how* this is rendered — renderer, tone mapping, shadows,
 * the fixed light pool, the census probe — is `Stage`'s, and everything about
 * how it looks is the profile it is handed. What is left here is the one thing
 * only this game can say: what is in the world, and which of it is physical.
 */
export function GameCanvas({ onReady }: { onReady: () => void }) {
  const skating = useGameStore(state => state.mode === "skating");
  return (
    <Stage profile={WINTER_DUSK}>
      <PhysicsWorld profile={VILLAGE_PHYSICS}>
        <Ready onReady={onReady} />
        <Village />
        <Player />
        <Pip />
        {skating ? <SkateTrails /> : null}
        <TapSnow />
        <SnowPeople />
        <DraftSnowPerson />
      </PhysicsWorld>
      <WorldMaterials />
      <Atmosphere />
      <AdventureCamera />
    </Stage>
  );
}

// Wait until the asynchronous renderer has mounted the village before covering
// the loading flake with the play button.
function Ready({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    const frame = requestAnimationFrame(onReady);
    return () => cancelAnimationFrame(frame);
  }, [onReady]);
  return null;
}
