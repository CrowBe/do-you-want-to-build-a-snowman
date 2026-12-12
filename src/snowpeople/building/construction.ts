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
import { identityOf } from "./identity";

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
  const needed: Inventory = {};
  for (const [slot, id] of Object.entries(loadout)) {
    if (!compatibleSlot(getMaterial(id), slot)) return false;
    needed[id] = (needed[id] ?? 0) + 1;
  }
  return Object.entries(needed).every(([id, count]) => (inventory[id] ?? 0) >= count);
};

export const derivePersonality = (
  loadout: Partial<SnowPersonLoadout>,
  snowPersonIndex: number,
  revealedSegments: readonly VillageSegmentId[],
  /** Places friends already walking are on their way to open. */
  claimedSegments: readonly VillageSegmentId[] = [],
): SnowPersonPersonality => {
  const traits = Object.values(loadout).flatMap((id) => getMaterial(id).traits);
  const traitCount = (trait: (typeof traits)[number]) => traits.filter((item) => item === trait).length;
  const enthusiasm = 0.8 + traitCount("jolly") * 0.18 + traitCount("bright") * 0.08;
  // Who they are comes from the combination of parts rather than from a handful
  // of stock personalities; `identity.ts` owns that mapping.
  const { title, tagline } = identityOf(loadout);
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

