import { useFrame } from "@react-three/fiber";
import { useGameStore } from "../../game/state/gameStore";
import { playerRuntime } from "../../player/playerRuntime";
import { chooseSpawn, hasWorldRoom } from "./spawnMaterials";
import { spawnRuntime } from "./spawnRuntime";

/**
 * The village quietly putting more treasures out.
 *
 * One frame callback for the whole world: it advances the spawn clock, and on
 * the ticks that come up "now", asks `chooseSpawn` where a treasure could go.
 * The decision is entirely in that function, which is why it can be tested
 * without a scene — this is only the clock and the commit.
 *
 * It runs while the child is exploring and stops while the workshop or a reveal
 * is up, so nothing arrives behind an overlay where she cannot see it happen.
 */
export function MaterialSpawner() {
  useFrame((_, delta) => {
    const state = useGameStore.getState();
    if (state.mode !== "exploring") return;

    // A place's debut treasure can push the world over its cap, so "is there
    // room" is a comparison rather than a count of free slots: while the world
    // is over, the clock keeps running and nothing is rolled, exactly as it
    // behaves at the cap.
    const room = hasWorldRoom(state.worldMaterials.length, state.revealedSegments.length);
    const wants = spawnRuntime.advance(delta, room, Math.random);
    if (!wants) return;

    const material = chooseSpawn(
      {
        worldMaterials: state.worldMaterials,
        inventory: state.inventory,
        revealedSegments: state.revealedSegments.map((segment) => segment.id),
        playerPosition: [playerRuntime.position.x, playerRuntime.position.z],
      },
      Math.random,
    );
    // Nowhere to put one right now — every spot is taken or the child is
    // standing in the only free corner. The pressure stays up, so the next tick
    // tries again rather than starting the wait over.
    if (!material) return;

    state.addWorldMaterial(material);
    spawnRuntime.spawned();
  });

  return null;
}
