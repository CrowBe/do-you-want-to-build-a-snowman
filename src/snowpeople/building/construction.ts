import { SNOWPERSON_WALK_SPEED } from "../../game/constants";
import type {
  ConstructionSlot,
  Inventory,
  SnowPersonLoadout,
  SnowPersonPersonality,
  VillageSegmentId,
} from "../../game/types";
import {
  VILLAGE_GATHERING_SPOTS,
  selectVillageSegment,
} from "../../world/village/segmentDefinitions";
import {
  compatibleSlot,
  getMaterial,
} from "../materials/materialDefinitions";

export const CONSTRUCTION_SLOTS: readonly ConstructionSlot[] = [
  "nose",
  "leftArm",
  "rightArm",
  "headwear",
  "accessory",
];

export const SLOT_LABELS: Record<ConstructionSlot, string> = {
  nose: "Nose",
  leftArm: "Left arm",
  rightArm: "Right arm",
  headwear: "Hat",
  accessory: "Finishing touch",
};

export const countDraftParts = (loadout: Partial<SnowPersonLoadout>) =>
  CONSTRUCTION_SLOTS.filter((slot) => Boolean(loadout[slot])).length;

export const canUseLoadout = (loadout: Partial<SnowPersonLoadout>, inventory: Inventory) => {
  if (
    CONSTRUCTION_SLOTS.some((slot) => {
      const materialId = loadout[slot];
      return !materialId || !compatibleSlot(getMaterial(materialId), slot);
    })
  ) return false;
  const needed: Inventory = {};
  for (const slot of CONSTRUCTION_SLOTS) {
    const materialId = loadout[slot]!;
    needed[materialId] = (needed[materialId] ?? 0) + 1;
  }
  return Object.entries(needed).every(([id, count]) => (inventory[id] ?? 0) >= count);
};

export const derivePersonality = (
  loadout: SnowPersonLoadout,
  snowPersonIndex: number,
  revealedSegments: readonly VillageSegmentId[],
  /** Places friends already walking are on their way to open. */
  claimedSegments: readonly VillageSegmentId[] = [],
): SnowPersonPersonality => {
  const traits = CONSTRUCTION_SLOTS.flatMap((slot) => getMaterial(loadout[slot]).traits);
  const traitCount = (trait: (typeof traits)[number]) => traits.filter((item) => item === trait).length;
  const enthusiasm = 0.8 + traitCount("jolly") * 0.18 + traitCount("bright") * 0.08;
  const isWoodland = traitCount("woodland") >= 2;
  const isHelper = traitCount("helper") >= 2;
  const title = isHelper ? "Village Helper" : isWoodland ? "Woodland Wanderer" : traitCount("fancy") >= 2 ? "Snowy Stylist" : "Happy Explorer";
  const tagline = isHelper
    ? "Always looking for a way to lend a hand."
    : isWoodland
      ? "Hums tiny songs to the pine trees."
      : traitCount("cozy") >= 2
        ? "Warm-hearted, even on the frostiest day."
        : "Ready to meet every neighbour in the village.";
  const segment = selectVillageSegment(loadout, revealedSegments, snowPersonIndex, claimedSegments);
  const capabilities = [
    ...(traitCount("strong") > 0 ? ["trail-maker"] : []),
    ...(traitCount("helper") > 0 ? ["village-helper"] : []),
  ];

  // With nowhere new to open, a friend takes a spot around the square rather
  // than setting off for a place that is already standing.
  const route = segment
    ? segment.route
    : [VILLAGE_GATHERING_SPOTS[snowPersonIndex % VILLAGE_GATHERING_SPOTS.length]];

  return {
    title,
    tagline,
    enthusiasm,
    walkSpeed: SNOWPERSON_WALK_SPEED * (0.9 + traitCount("jolly") * 0.08),
    bounce: 0.035 + enthusiasm * 0.025,
    route,
    destination: route[route.length - 1],
    segmentId: segment?.id ?? null,
    capabilities,
  };
};

export const SNOWPERSON_NAMES = ["Pip", "Mallow", "Tumble", "Juniper", "Pebble", "Mittens"] as const;
