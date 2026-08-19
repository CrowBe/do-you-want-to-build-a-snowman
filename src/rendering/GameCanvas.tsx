import { ChaseCamera, PhysicsWorld, Stage } from "../engine";
import { Player } from "../player/Player";
import { playerRuntime } from "../player/playerRuntime";
import { SnowPeople } from "../snowpeople/SnowPeople";
import { DraftSnowPerson } from "../snowpeople/building/DraftSnowPerson";
import { Village } from "../world/village/Village";
import { WorldMaterials } from "../world/materials/WorldMaterials";
import { Atmosphere } from "./Atmosphere";
import { VILLAGE_CAMERA, VILLAGE_PHYSICS, WINTER_DUSK } from "./villageStage";

/**
 * The village, hung on the harness.
 *
 * Everything about *how* this is rendered — renderer, tone mapping, shadows,
 * the fixed light pool, the census probe — is `Stage`'s, and everything about
 * how it looks is the profile it is handed. What is left here is the one thing
 * only this game can say: what is in the world, and which of it is physical.
 */
export function GameCanvas() {
  return (
    <Stage profile={WINTER_DUSK}>
      <PhysicsWorld profile={VILLAGE_PHYSICS}>
        <Village />
        <Player />
        <SnowPeople />
        <DraftSnowPerson />
      </PhysicsWorld>
      <WorldMaterials />
      <Atmosphere />
      <ChaseCamera target={playerRuntime} profile={VILLAGE_CAMERA} />
    </Stage>
  );
}
