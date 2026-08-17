import {
  MATERIAL_SCARCITY_BOOST,
  MATERIAL_SPAWN_CLEARANCE,
  MATERIAL_SPAWN_WEIGHTS,
  MATERIAL_STARTING_KIT,
  MATERIAL_WORLD_CAP,
  MATERIAL_WORLD_CAP_PER_PLACE,
} from "../../game/constants";
import type {
  Inventory,
  MaterialDefinition,
  MaterialSlot,
  SpawnZoneId,
  VillageSegmentId,
  WorldMaterial,
} from "../../game/types";
import { MATERIAL_DEFINITIONS } from "../../snowpeople/materials/materialDefinitions";
import { REST_SPOTS, restSpotHeight, type RestSpot } from "./restSpots";

export const createRandom = (seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0) => {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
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

const restingAt = (
  definition: MaterialDefinition,
  spot: RestSpot,
  random: () => number,
  arrivedAt?: number,
): WorldMaterial => ({
  instanceId: `${definition.id}-${Math.floor(random() * 1_000_000_000).toString(36)}`,
  definitionId: definition.id,
  position: [spot.x, restSpotHeight(spot), spot.z],
  // A little play on the authored facing so a repeated spot never looks copied.
  rotation: spot.rotation + (random() * 2 - 1) * 0.28,
  surface: spot.surface,
  arrivedAt,
});

/** The handful of treasures already lying about when a run begins. */
export const createMaterialSpawns = (): WorldMaterial[] => {
  const random = createRandom();
  const takeSpot = createSpotBags(random);
  const spawns: WorldMaterial[] = [];

  for (const definition of MATERIAL_DEFINITIONS) {
    const count = MATERIAL_STARTING_KIT[definition.id as keyof typeof MATERIAL_STARTING_KIT] ?? 0;
    for (let index = 0; index < count; index += 1) {
      spawns.push(restingAt(definition, takeSpot(definition.spawnZone), random));
    }
  }

  return spawns;
};

/**
 * How many treasures the world may hold at once.
 *
 * The cap is what makes waiting turn into walking: once it is reached nothing
 * more appears until something is picked up. It grows with the map so that a
 * village of eight places is not being fed at a one-square village's rate.
 */
export const worldMaterialCap = (openPlaces: number) =>
  MATERIAL_WORLD_CAP + openPlaces * MATERIAL_WORLD_CAP_PER_PLACE;

/** What a finished snow friend needs, per slot. Two arms, one of everything else. */
const SLOT_DEMAND: Record<MaterialSlot, number> = {
  nose: 1,
  arm: 2,
  headwear: 1,
  accessory: 1,
};

/**
 * The slots the child could not fill from what she is carrying right now.
 *
 * This is the whole of the anti-deadlock rule. The old world had eight arms in
 * it and no way to make a ninth, so a village that ran out of branches stayed
 * out of branches; weighting the shortage up means the thing you are missing is
 * the thing most likely to turn up next, without the village ever refusing to
 * produce anything else.
 */
export const unmetSlots = (inventory: Inventory): Set<MaterialSlot> => {
  const held: Record<MaterialSlot, number> = { nose: 0, arm: 0, headwear: 0, accessory: 0 };
  for (const definition of MATERIAL_DEFINITIONS) {
    held[definition.slot] += inventory[definition.id] ?? 0;
  }
  return new Set(
    (Object.keys(SLOT_DEMAND) as MaterialSlot[]).filter((slot) => held[slot] < SLOT_DEMAND[slot]),
  );
};

export interface SpawnContext {
  worldMaterials: readonly WorldMaterial[];
  inventory: Inventory;
  revealedSegments: readonly VillageSegmentId[];
  /** Where the child is standing, so nothing appears in her lap. */
  playerPosition: readonly [number, number];
}

const spawnWeight = (definition: MaterialDefinition, shortages: Set<MaterialSlot>) => {
  const base = MATERIAL_SPAWN_WEIGHTS[definition.id as keyof typeof MATERIAL_SPAWN_WEIGHTS] ?? 0;
  return shortages.has(definition.slot) ? base * MATERIAL_SCARCITY_BOOST : base;
};

/**
 * Picks the next treasure the village produces, and where it turns up — or
 * `null` when there is nowhere sensible to put one.
 *
 * A candidate needs three things: its place has to be open, its zone has to
 * have a free rest spot left, and that spot has to be far enough from the child
 * that she finds it rather than watches it appear.
 */
export const chooseSpawn = (context: SpawnContext, random: () => number): WorldMaterial | null => {
  const occupied = new Set(
    context.worldMaterials.map((item) => `${item.position[0]},${item.position[2]}`),
  );
  const [playerX, playerZ] = context.playerPosition;
  const shortages = unmetSlots(context.inventory);

  const candidates: { definition: MaterialDefinition; spots: RestSpot[]; weight: number }[] = [];
  let total = 0;

  for (const definition of MATERIAL_DEFINITIONS) {
    if (definition.requiresSegment && !context.revealedSegments.includes(definition.requiresSegment)) {
      continue;
    }
    const weight = spawnWeight(definition, shortages);
    if (weight <= 0) continue;

    const spots = REST_SPOTS[definition.spawnZone].filter(
      (spot) =>
        !occupied.has(`${spot.x},${spot.z}`) &&
        Math.hypot(spot.x - playerX, spot.z - playerZ) > MATERIAL_SPAWN_CLEARANCE,
    );
    if (!spots.length) continue;

    candidates.push({ definition, spots, weight });
    total += weight;
  }

  if (!candidates.length) return null;

  let roll = random() * total;
  const chosen = candidates.find((candidate) => (roll -= candidate.weight) < 0) ?? candidates.at(-1)!;
  const spot = chosen.spots[Math.floor(random() * chosen.spots.length)];

  return restingAt(chosen.definition, spot, random, Date.now());
};
