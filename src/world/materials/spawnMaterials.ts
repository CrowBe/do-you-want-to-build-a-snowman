import { MATERIAL_SPAWN_COUNTS } from "../../game/constants";
import type { SpawnZoneId, WorldMaterial } from "../../game/types";
import { MATERIAL_DEFINITIONS } from "../../snowpeople/materials/materialDefinitions";
import { REST_SPOTS, restSpotHeight, type RestSpot } from "./restSpots";

const createRandom = () => {
  let seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
  return () => {
    seed += 0x6d2b79f5;
    let value = seed;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
};

/**
 * Every zone is authored with more rest spots than it has items, so a run draws
 * from a shuffled bag and no two treasures share a doorstep. If a zone ever runs
 * dry the bag refills, which keeps the spawn counts contractual rather than
 * hostage to the spot list.
 */
const createSpotBags = (random: () => number) => {
  const bags = new Map<SpawnZoneId, RestSpot[]>();

  const refill = (zone: SpawnZoneId) => {
    const shuffled = [...REST_SPOTS[zone]];
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(random() * (index + 1));
      [shuffled[index], shuffled[swap]] = [shuffled[swap], shuffled[index]];
    }
    bags.set(zone, shuffled);
    return shuffled;
  };

  return (zone: SpawnZoneId) => {
    const bag = bags.get(zone)?.length ? bags.get(zone)! : refill(zone);
    return bag.pop()!;
  };
};

export const createMaterialSpawns = (): WorldMaterial[] => {
  const random = createRandom();
  const takeSpot = createSpotBags(random);
  const spawns: WorldMaterial[] = [];

  for (const material of MATERIAL_DEFINITIONS) {
    const count = MATERIAL_SPAWN_COUNTS[material.id as keyof typeof MATERIAL_SPAWN_COUNTS] ?? 1;

    for (let index = 0; index < count; index += 1) {
      const spot = takeSpot(material.spawnZone);

      spawns.push({
        instanceId: `${material.id}-${index}-${Math.floor(random() * 1_000_000)}`,
        definitionId: material.id,
        position: [spot.x, restSpotHeight(spot), spot.z],
        // A little play on the authored facing so a repeated spot never looks copied.
        rotation: spot.rotation + (random() * 2 - 1) * 0.28,
        surface: spot.surface,
      });
    }
  }

  return spawns;
};
