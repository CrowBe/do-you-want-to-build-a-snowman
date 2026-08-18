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

/**
 * Whether the village may put another treasure down.
 *
 * The count is compared against the cap rather than checked for equality with
 * it, because a place's debut treasure (below) is forced out whatever the cap
 * says — so the world can sit *above* its ceiling rather than exactly on it.
 * That one comparison is the whole of handling the overflow: the drip spawner
 * stays quiet, banking its pressure, until the child has carried enough away
 * for the count to come back under, and then carries on as before.
 */
export const hasWorldRoom = (worldMaterialCount: number, openPlaces: number) =>
  worldMaterialCount < worldMaterialCap(openPlaces);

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

/**
 * The treasures that belong to one place — the ones whose `requiresSegment`
 * names it, and which therefore cannot exist anywhere until it has risen.
 */
const treasuresOf = (segmentId: VillageSegmentId) =>
  MATERIAL_DEFINITIONS.filter((definition) => definition.requiresSegment === segmentId);

export interface DebutContext {
  worldMaterials: readonly WorldMaterial[];
  /** Where the child is standing, so a debut treasure prefers not to land in her lap. */
  playerPosition: readonly [number, number];
}

/**
 * The treasure a place brings with it, put out the moment it rises.
 *
 * Walking to a new place used to be able to end in nothing: its own treasure is
 * the rarest thing in the weights table on purpose, so the reward for a journey
 * could be a village that had not got round to producing one yet. A place now
 * arrives with at least one of the things only it has, and it arrives
 * **whatever the cap says** — a guarantee that a full world could veto would not
 * be a guarantee. `hasWorldRoom` above is what keeps that honest afterwards.
 *
 * The child's position is a preference here rather than the hard rule it is for
 * the drip spawner: if she is standing in the middle of the only free corner of
 * a brand-new place, putting the treasure at the far end of it is better than
 * skipping it. Returns `null` only for a place that has nothing of its own, or
 * whose every spot is somehow already taken.
 */
export const chooseDebutSpawn = (
  segmentId: VillageSegmentId,
  context: DebutContext,
  random: () => number,
): WorldMaterial | null => {
  const occupied = new Set(
    context.worldMaterials.map((item) => `${item.position[0]},${item.position[2]}`),
  );
  const [playerX, playerZ] = context.playerPosition;

  const candidates: { definition: MaterialDefinition; spots: RestSpot[]; weight: number }[] = [];
  let total = 0;

  for (const definition of treasuresOf(segmentId)) {
    const free = REST_SPOTS[definition.spawnZone].filter(
      (spot) => !occupied.has(`${spot.x},${spot.z}`),
    );
    if (!free.length) continue;
    // Weighted the same way the drip spawner weighs them, so a place with two
    // treasures of its own debuts the rarer one about as often as it is rare.
    const weight = Math.max(spawnWeight(definition, new Set()), 0.0001);
    candidates.push({ definition, spots: free, weight });
    total += weight;
  }

  if (!candidates.length) return null;

  let roll = random() * total;
  const chosen = candidates.find((candidate) => (roll -= candidate.weight) < 0) ?? candidates.at(-1)!;

  const clear = chosen.spots.filter(
    (spot) => Math.hypot(spot.x - playerX, spot.z - playerZ) > MATERIAL_SPAWN_CLEARANCE,
  );
  const spot = clear.length
    ? clear[Math.floor(random() * clear.length)]
    // Nothing far enough away: the furthest spot there is beats no treasure.
    : chosen.spots.reduce((furthest, candidate) =>
      Math.hypot(candidate.x - playerX, candidate.z - playerZ) >
      Math.hypot(furthest.x - playerX, furthest.z - playerZ)
        ? candidate
        : furthest);

  // No `arrivedAt`: the place rises with the treasure already lying in it, the
  // way the opening kit lies in the village, rather than pushing itself up out
  // of ground that is itself still arriving.
  return restingAt(chosen.definition, spot, random);
};
