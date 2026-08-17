import type {
  ConstructionSlot,
  MaterialDefinition,
  SnowPersonLoadout,
} from "../../game/types";
import { MATERIAL_DEFINITIONS, getMaterial } from "../materials/materialDefinitions";

/**
 * Who a snow friend turns out to be, given what she was built out of.
 *
 * The rule this file exists to keep is that **every combination of parts is a
 * different character** — not a different arrangement of the same four stock
 * personalities. That is done by construction rather than by hashing and
 * hoping: each slot owns one piece of the identity, so a change anywhere
 * changes the friend who comes out.
 *
 *   nose + hat  →  the given name      "Pip" + "kin"        → Pipkin
 *   the arms    →  the family name     "bram" + "whisk"     → Bramwhisk
 *   the accessory → the title          "the Button-Bright"
 *
 * Each of those three is injective on the parts that feed it, so the three
 * together cannot collide — `identity.test.ts` walks the whole permutation
 * space and checks it, which is what makes adding a material safe.
 *
 * The arms are read as an unordered pair on purpose: swapping a friend's left
 * and right arm is the same friend holding things the other way round, not
 * somebody new. It still *looks* different, because the model puts each arm
 * where it was placed.
 *
 * Everything else about them — how they were rolled, their colouring, the face
 * drawn on them — is the `signature` below, derived from the same combination.
 */

export interface CharacterSignature {
  /** Snow colours for the base, body, and head, in that order. */
  snow: readonly [string, string, string];
  /** How this one was rolled: wide or narrow, tall or squat, big-headed or not. */
  girth: number;
  stature: number;
  head: number;
  /** The face: how wide the smile is drawn and how far it curves. */
  smileWidth: number;
  smileCurve: number;
  eyeSpacing: number;
  /** Rosy cheeks, on the ones who got them. */
  cheeks: string | null;
  /** Frost glint colour, taken from the finishing touch they are wearing. */
  glint: string;
}

export interface SnowPersonIdentity {
  name: string;
  /** Their epithet, earned from the finishing touch: "the Star-Bearer". */
  title: string;
  tagline: string;
  signature: CharacterSignature;
}

const ARM_SLOTS = ["leftArm", "rightArm"] as const;

const capitalise = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

const definitionOrder = new Map(MATERIAL_DEFINITIONS.map((material, index) => [material.id, index]));

/** The two arms, in a fixed order, so left/right is not a different friend. */
const armPair = (loadout: Partial<SnowPersonLoadout>) =>
  ARM_SLOTS.map((slot) => loadout[slot])
    .filter((id): id is string => Boolean(id))
    .sort((left, right) => (definitionOrder.get(left) ?? 0) - (definitionOrder.get(right) ?? 0));

/**
 * The combination itself, written down. Two friends share a key exactly when
 * they are the same character, which is what everything here is derived from.
 */
export const loadoutKey = (loadout: Partial<SnowPersonLoadout>) =>
  [loadout.nose ?? "-", armPair(loadout).join("+") || "-", loadout.headwear ?? "-", loadout.accessory ?? "-"]
    .join("|");

const givenName = (loadout: Partial<SnowPersonLoadout>) => {
  const stem = loadout.nose ? getMaterial(loadout.nose).identity : "Snow";
  const ending = loadout.headwear ? getMaterial(loadout.headwear).identity : "y";
  return capitalise(stem) + ending;
};

const familyName = (loadout: Partial<SnowPersonLoadout>) => {
  const arms = armPair(loadout).map(getMaterial);
  if (!arms.length) return "Mittens";
  if (arms.length === 1) return capitalise(arms[0].identity) + "field";
  // Both arms the same is a word of its own, because doubling a syllable reads
  // as a stutter rather than a surname.
  if (arms[0].id === arms[1].id) return capitalise(arms[0].identityPair ?? arms[0].identity);
  return capitalise(arms[0].identity) + arms[1].identity;
};

/** FNV-1a, so the look of a friend is stable for a combination across runs. */
const hashKey = (key: string) => {
  let hash = 0x811c9dc5;
  for (let index = 0; index < key.length; index += 1) {
    hash ^= key.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash;
};

/**
 * Snow is snow: these are deliberately near-white, and pull apart only in the
 * direction the light is already going. Read side by side they are five
 * different snow friends; read alone, each is simply a snow friend.
 */
const SNOW_TINTS: readonly (readonly [string, string, string])[] = [
  ["#e9f0f6", "#f5fbfe", "#ecf2f8"],
  ["#eaeff3", "#fbfdff", "#f0f4f7"],
  ["#e5eef7", "#f2f8fe", "#e8f1fa"],
  ["#f0efe9", "#fcfaf4", "#f2f0ea"],
  ["#e7eef1", "#f4fafb", "#eaf2f4"],
];

/** How the three snowballs were rolled. Nobody rolls two the same. */
const BUILDS: readonly { girth: number; stature: number; head: number }[] = [
  { girth: 1, stature: 1, head: 1 },
  { girth: 1.09, stature: 0.95, head: 1.03 },
  { girth: 0.93, stature: 1.06, head: 0.96 },
  { girth: 1.04, stature: 1.01, head: 1.09 },
  { girth: 0.97, stature: 0.97, head: 0.92 },
  { girth: 1.06, stature: 1.04, head: 0.98 },
];

const SMILES: readonly { width: number; curve: number }[] = [
  { width: 0.16, curve: 0.024 },
  { width: 0.19, curve: 0.038 },
  { width: 0.14, curve: 0.014 },
  { width: 0.175, curve: 0.03 },
];

const EYE_SPACINGS = [0.13, 0.115, 0.145] as const;
const CHEEKS = [null, "#f0b6b4", null, "#eec3ae"] as const;

export const signatureOf = (loadout: Partial<SnowPersonLoadout>): CharacterSignature => {
  const hash = hashKey(loadoutKey(loadout));
  const build = BUILDS[hash % BUILDS.length];
  const smile = SMILES[(hash >>> 5) % SMILES.length];
  const accessory = loadout.accessory ? getMaterial(loadout.accessory) : null;

  return {
    snow: SNOW_TINTS[(hash >>> 3) % SNOW_TINTS.length],
    girth: build.girth,
    stature: build.stature,
    head: build.head,
    smileWidth: smile.width,
    smileCurve: smile.curve,
    eyeSpacing: EYE_SPACINGS[(hash >>> 9) % EYE_SPACINGS.length],
    cheeks: CHEEKS[(hash >>> 12) % CHEEKS.length],
    glint: accessory?.color ?? "#dff7ff",
  };
};

const LOADOUT_SLOTS: readonly ConstructionSlot[] = [
  "nose",
  "leftArm",
  "rightArm",
  "headwear",
  "accessory",
];

const traitsOf = (loadout: Partial<SnowPersonLoadout>): MaterialDefinition["traits"][number][] =>
  LOADOUT_SLOTS.flatMap((slot) => {
    const id = loadout[slot];
    return id ? getMaterial(id).traits : [];
  });

/**
 * What they are like, from the traits their parts carry. Two friends can share
 * a line here — a temperament is not an identity — while their name, title and
 * look still tell them apart.
 */
const TAGLINES: readonly { trait: MaterialDefinition["traits"][number]; line: string }[] = [
  { trait: "helper", line: "Always looking for a way to lend a hand." },
  { trait: "woodland", line: "Hums tiny songs to the pine trees." },
  { trait: "cozy", line: "Warm-hearted, even on the frostiest day." },
  { trait: "curious", line: "Wants to know what is over the next hill." },
  { trait: "strong", line: "Would carry the whole woodpile, and offers to." },
  { trait: "fancy", line: "Dressed for a party nobody has announced yet." },
  { trait: "bright", line: "Catches whatever light there is going." },
  { trait: "jolly", line: "Laughs first, and loudest, at everything." },
];

export const identityOf = (loadout: Partial<SnowPersonLoadout>): SnowPersonIdentity => {
  const traits = traitsOf(loadout);
  const count = (trait: MaterialDefinition["traits"][number]) =>
    traits.filter((item) => item === trait).length;
  const strongest = TAGLINES.find((entry) => count(entry.trait) >= 2);

  return {
    name: `${givenName(loadout)} ${familyName(loadout)}`,
    title: loadout.accessory ? getMaterial(loadout.accessory).identity : "the Snow-Shy",
    tagline: strongest?.line ?? "Ready to meet every neighbour in the village.",
    signature: signatureOf(loadout),
  };
};
