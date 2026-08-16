import type {
  ConstructionSlot,
  SnowPersonLoadout,
  Vec3,
  VillageSegmentId,
} from "../../game/types";
import { getMaterial } from "../../snowpeople/materials/materialDefinitions";

export interface VillageSegmentDefinition {
  id: VillageSegmentId;
  name: string;
  shortName: string;
  description: string;
  destination: Vec3;
}

export const VILLAGE_SEGMENTS: Record<VillageSegmentId, VillageSegmentDefinition> = {
  "woodland-glade": {
    id: "woodland-glade",
    name: "Whispering Glade",
    shortName: "the northern edge",
    description: "A piney clearing with a frozen pond and rare winter flowers.",
    destination: [0, 0.1, 12.7],
  },
  "frostfair-market": {
    id: "frostfair-market",
    name: "Frostfair Market",
    shortName: "the eastern edge",
    description: "A bright little market full of bunting, stalls, and tinkling treasures.",
    destination: [12.7, 0.1, 5],
  },
};

const LOADOUT_SLOTS: readonly ConstructionSlot[] = [
  "nose",
  "leftArm",
  "rightArm",
  "headwear",
  "accessory",
];

export const selectVillageSegment = (
  loadout: SnowPersonLoadout,
  alreadyRevealed: readonly VillageSegmentId[],
  snowPersonIndex: number,
) => {
  const traits = LOADOUT_SLOTS.flatMap((slot) => getMaterial(loadout[slot]).traits);
  const woodlandScore = traits.filter((trait) => trait === "woodland" || trait === "strong").length;
  const marketScore = traits.filter(
    (trait) => trait === "cozy" || trait === "helper" || trait === "fancy" || trait === "jolly",
  ).length;
  const preferred: VillageSegmentId = woodlandScore === marketScore
    ? snowPersonIndex % 2 === 0 ? "woodland-glade" : "frostfair-market"
    : woodlandScore > marketScore ? "woodland-glade" : "frostfair-market";
  const alternatives = (Object.keys(VILLAGE_SEGMENTS) as VillageSegmentId[]).filter(
    (id) => !alreadyRevealed.includes(id),
  );
  const selectedId = alternatives.includes(preferred) ? preferred : alternatives[0] ?? preferred;
  return VILLAGE_SEGMENTS[selectedId];
};
