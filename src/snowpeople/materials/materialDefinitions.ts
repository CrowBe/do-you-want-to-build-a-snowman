import type { MaterialDefinition, Inventory } from "../../game/types";

/**
 * Everything about one treasure, in one entry.
 *
 * A treasure's odds of turning up and how many of it a run opens with used to
 * live in the tuning table, keyed by hand-typed ids that nothing checked — a
 * misspelt key silently meant "never spawns", and adding a treasure meant
 * remembering three files. Both are fields here now, and the two tables below
 * are derived, so a treasure cannot be half-declared.
 */
const defineMaterial = (definition: MaterialDefinition) => definition;

export const MATERIAL_DEFINITIONS = [
  defineMaterial({
    id: "carrot",
    name: "Garden Carrot",
    shortName: "Carrot",
    icon: "◆",
    slot: "nose",
    model: "carrot",
    color: "#f28b38",
    accent: "#3f8c4a",
    traits: ["bright", "jolly"],
    identity: "Pip",
    spawnZone: "garden",
    weight: 8,
    startingCount: 1,
  }),
  defineMaterial({
    id: "pineCone",
    name: "Tiny Pine Cone",
    shortName: "Pine cone",
    icon: "♢",
    slot: "nose",
    model: "pineCone",
    color: "#8d5f3b",
    accent: "#60412c",
    traits: ["woodland", "curious"],
    identity: "Cobb",
    spawnZone: "trees",
    weight: 7,
    startingCount: 1,
  }),
  defineMaterial({
    id: "littleStick",
    name: "Little Twig",
    shortName: "Twig",
    icon: "⌁",
    slot: "nose",
    model: "littleStick",
    color: "#7a5134",
    accent: "#b07d50",
    traits: ["woodland"],
    identity: "Twig",
    spawnZone: "trees",
    weight: 7,
    startingCount: 1,
  }),
  defineMaterial({
    id: "branch",
    name: "Sturdy Branch",
    shortName: "Branch",
    icon: "ϟ",
    slot: "arm",
    model: "branch",
    color: "#765037",
    accent: "#4d7252",
    traits: ["strong", "woodland"],
    identity: "bram",
    identityPair: "Bramblewick",
    spawnZone: "trees",
    weight: 10,
    startingCount: 2,
  }),
  defineMaterial({
    id: "broom",
    name: "Cheery Broom",
    shortName: "Broom",
    icon: "⋇",
    slot: "arm",
    model: "broom",
    color: "#d69547",
    accent: "#6f4c2c",
    traits: ["helper", "jolly"],
    identity: "whisk",
    identityPair: "Whiskaway",
    spawnZone: "houses",
    weight: 7,
    startingCount: 1,
  }),
  defineMaterial({
    id: "woodenSpoon",
    name: "Wooden Spoon",
    shortName: "Spoon",
    icon: "●",
    slot: "arm",
    model: "woodenSpoon",
    color: "#bc8451",
    accent: "#815538",
    traits: ["curious", "helper"],
    identity: "ladle",
    identityPair: "Ladleton",
    spawnZone: "houses",
    weight: 7,
    startingCount: 1,
  }),
  defineMaterial({
    id: "woolHat",
    name: "Berry Wool Hat",
    shortName: "Wool hat",
    icon: "⌂",
    slot: "headwear",
    model: "woolHat",
    color: "#d94b5f",
    accent: "#fff0d5",
    traits: ["cozy", "jolly"],
    identity: "kin",
    spawnZone: "houses",
    weight: 6,
    startingCount: 1,
  }),
  defineMaterial({
    id: "bucket",
    name: "Blue Bucket",
    shortName: "Bucket",
    icon: "▱",
    slot: "headwear",
    model: "bucket",
    color: "#4e91c8",
    accent: "#d9edf8",
    traits: ["strong", "helper"],
    identity: "sy",
    spawnZone: "garden",
    weight: 6,
    startingCount: 1,
  }),
  defineMaterial({
    id: "saucepan",
    name: "Little Saucepan",
    shortName: "Saucepan",
    icon: "◒",
    slot: "headwear",
    model: "saucepan",
    color: "#64788a",
    accent: "#bdd0dc",
    traits: ["curious", "fancy"],
    identity: "ling",
    spawnZone: "houses",
    weight: 5,
    startingCount: 1,
  }),
  defineMaterial({
    id: "scarf",
    name: "Sunny Scarf",
    shortName: "Scarf",
    icon: "≈",
    slot: "accessory",
    model: "scarf",
    color: "#f2b84b",
    accent: "#d94b5f",
    traits: ["cozy", "bright"],
    identity: "the Sunny-Scarfed",
    spawnZone: "houses",
    weight: 3,
  }),
  defineMaterial({
    id: "buttons",
    name: "Three Buttons",
    shortName: "Buttons",
    icon: "⁙",
    slot: "accessory",
    model: "buttons",
    color: "#283c4d",
    accent: "#536e7f",
    traits: ["jolly"],
    identity: "the Button-Bright",
    spawnZone: "houses",
    weight: 3,
    startingCount: 1,
  }),
  defineMaterial({
    id: "winterFlowers",
    name: "Winter Flowers",
    shortName: "Flowers",
    icon: "✤",
    slot: "accessory",
    model: "winterFlowers",
    color: "#ef7fa0",
    accent: "#f7e98f",
    traits: ["fancy", "bright"],
    identity: "the Frost-Flowered",
    spawnZone: "woodlandGlade",
    requiresSegment: "woodland-glade",
    weight: 2,
  }),
  defineMaterial({
    id: "silverButtons",
    name: "Frostfair Bells",
    shortName: "Jingle bells",
    icon: "⁙",
    slot: "accessory",
    model: "bells",
    color: "#f0bf4d",
    accent: "#e76862",
    traits: ["jolly", "fancy"],
    identity: "the Jingle-Hearted",
    spawnZone: "frostfairMarket",
    requiresSegment: "frostfair-market",
    weight: 2,
  }),
  defineMaterial({
    id: "driftwood",
    name: "Sea-Polished Driftwood",
    shortName: "Driftwood",
    icon: "≁",
    slot: "arm",
    model: "driftwood",
    color: "#b9b2a4",
    accent: "#7f9aa4",
    traits: ["curious", "strong"],
    identity: "tide",
    identityPair: "Tidewash",
    spawnZone: "mistlightHarbour",
    requiresSegment: "mistlight-harbour",
    weight: 6,
  }),
  defineMaterial({
    id: "cocoaMug",
    name: "Never-Empty Cocoa Mug",
    shortName: "Cocoa mug",
    icon: "◓",
    slot: "headwear",
    model: "cocoaMug",
    color: "#e8d7c2",
    accent: "#5b3520",
    traits: ["cozy", "helper"],
    identity: "othy",
    spawnZone: "emberlightHollow",
    requiresSegment: "emberlight-hollow",
    weight: 5,
  }),
  defineMaterial({
    id: "starLantern",
    name: "Fallen Star Lantern",
    shortName: "Star lantern",
    icon: "✧",
    slot: "accessory",
    model: "starLantern",
    color: "#a8d8ff",
    accent: "#fff0a6",
    traits: ["bright", "fancy"],
    identity: "the Star-Bearer",
    spawnZone: "starfallOverlook",
    requiresSegment: "starfall-overlook",
    weight: 2,
  }),
  defineMaterial({
    id: "tobogganSlat",
    name: "Toboggan Slat",
    shortName: "Sled slat",
    icon: "▤",
    slot: "arm",
    model: "tobogganSlat",
    color: "#c2543f",
    accent: "#e6d3ad",
    traits: ["strong", "jolly"],
    identity: "glide",
    identityPair: "Glidewell",
    spawnZone: "sugarloafSlopes",
    requiresSegment: "sugarloaf-slopes",
    weight: 5,
  }),
  defineMaterial({
    id: "orchardGarland",
    name: "Orchard Garland",
    shortName: "Garland",
    icon: "❀",
    slot: "accessory",
    model: "orchardGarland",
    color: "#7fae74",
    accent: "#e2718a",
    traits: ["cozy", "fancy"],
    identity: "the Garlanded",
    spawnZone: "snowdropOrchard",
    requiresSegment: "snowdrop-orchard",
    weight: 2,
  }),
  defineMaterial({
    id: "ribbonRosette",
    name: "Prize Rosette",
    shortName: "Rosette",
    icon: "✺",
    slot: "accessory",
    model: "ribbonRosette",
    color: "#e2687d",
    accent: "#f7d06c",
    traits: ["fancy", "jolly"],
    identity: "the Prize-Winner",
    spawnZone: "candlewickWorkshop",
    requiresSegment: "candlewick-workshop",
    weight: 2,
  }),
] as const satisfies readonly MaterialDefinition[];

/**
 * What is already lying in the village when a run starts.
 *
 * Deliberately thin. The old opening scattered thirty-two treasures, which was
 * both the whole game's supply and its ceiling: four snow friends' worth of arms
 * and then nothing, ever. The village keeps producing now, so the opening kit
 * only has to furnish the first friend or two and leave the rest to be found.
 * Exactly one decorative treasure is in it — the buttons — because the finishing
 * touch is meant to be the thing you go somewhere to fetch.
 */
export const MATERIAL_STARTING_KIT: Inventory = Object.fromEntries(
  MATERIAL_DEFINITIONS.filter((material) => material.startingCount).map((material) => [
    material.id,
    material.startingCount as number,
  ]),
);

/**
 * Relative odds of a treasure being the one that turns up next, once the
 * village decides something should.
 *
 * Weights are read straight against each other: a branch at 10 arrives five
 * times as often as jingle bells at 2. Decorative accessories sit at the bottom
 * on purpose, and the ones from the far places sit lower still — a garland is
 * worth walking to the orchard for only if it is not also lying by the well.
 */
export const MATERIAL_SPAWN_WEIGHTS: Readonly<Record<string, number>> = Object.fromEntries(
  MATERIAL_DEFINITIONS.map((material) => [material.id, material.weight]),
);

export const MATERIAL_BY_ID = new Map<string, MaterialDefinition>(
  MATERIAL_DEFINITIONS.map((material) => [material.id, material]),
);

export const getMaterial = (id: string) => {
  const material = MATERIAL_BY_ID.get(id);
  if (!material) throw new Error(`Unknown material: ${id}`);
  return material;
};

export const compatibleSlot = (material: MaterialDefinition, slot: string) =>
  material.slot === slot || (material.slot === "arm" && (slot === "leftArm" || slot === "rightArm"));
