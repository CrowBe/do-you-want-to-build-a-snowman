import type { Vec3 } from "../engine";

/** A point in world space. The harness owns the shape; the game re-exports it. */
export type { Vec3 };

export type ConstructionSlot =
  | "nose"
  | "leftArm"
  | "rightArm"
  | "headwear"
  | "accessory";

export type MaterialSlot = "nose" | "arm" | "headwear" | "accessory";

export type MaterialTrait =
  | "bright"
  | "woodland"
  | "strong"
  | "cozy"
  | "curious"
  | "jolly"
  | "helper"
  | "fancy";

export type MaterialModel =
  | "carrot"
  | "pineCone"
  | "littleStick"
  | "branch"
  | "driftwood"
  | "broom"
  | "woodenSpoon"
  | "woolHat"
  | "bucket"
  | "saucepan"
  | "cocoaMug"
  | "scarf"
  | "buttons"
  | "bells"
  | "starLantern"
  | "winterFlowers"
  | "tobogganSlat"
  | "orchardGarland"
  | "ribbonRosette";

export interface MaterialDefinition {
  id: string;
  name: string;
  shortName: string;
  icon: string;
  slot: MaterialSlot;
  model: MaterialModel;
  color: string;
  accent: string;
  traits: MaterialTrait[];
  spawnZone: SpawnZoneId;
  requiresSegment?: VillageSegmentId;
  /**
   * This material's share of a snow friend's identity. What it means depends on
   * the slot the material fills, and between them the four slots name a
   * character nobody else can have — see `snowpeople/building/identity.ts`.
   *
   * - `nose`: the stem of their given name, "Pip"
   * - `headwear`: the ending on it, "kin" → Pipkin
   * - `arm`: one syllable of the family name, "bram" + "whisk" → Bramwhisk
   * - `accessory`: their title outright, "the Button-Bright"
   */
  identity: string;
  /** Arms only: the family name when a friend has two of this same arm. */
  identityPair?: string;
  /**
   * This treasure's share of the odds when the village produces the next one.
   * Read straight against every other weight, so a 10 arrives five times as
   * often as a 2.
   */
  weight: number;
  /** How many are already lying about when a run begins. Absent means none. */
  startingCount?: number;
}

export type VillageSegmentId =
  | "woodland-glade"
  | "frostfair-market"
  | "mistlight-harbour"
  | "emberlight-hollow"
  | "starfall-overlook"
  | "snowdrop-orchard"
  | "candlewick-workshop"
  | "sugarloaf-slopes";

export type SpawnZoneId =
  | "garden"
  | "trees"
  | "houses"
  | "woodlandGlade"
  | "frostfairMarket"
  | "mistlightHarbour"
  | "emberlightHollow"
  | "starfallOverlook"
  | "snowdropOrchard"
  | "candlewickWorkshop"
  | "sugarloafSlopes";

/**
 * What a treasure is resting on. Snow gets a scuffed dimple pressed around the
 * item; a prop (a rail, a counter, a barrel lid) is already a surface.
 */
export type RestSurface = "snow" | "prop";

export interface WorldMaterial {
  instanceId: string;
  definitionId: string;
  /** The resting surface the item sits on, not the item's own origin. */
  position: Vec3;
  rotation: number;
  surface: RestSurface;
  /**
   * When the village produced this one. Absent for the opening kit, which is
   * already lying there — only a treasure that turned up mid-run settles into
   * the snow in front of the player.
   */
  arrivedAt?: number;
}

export type Inventory = Record<string, number>;

export type SnowPersonLoadout = Record<ConstructionSlot, string>;

export interface SnowPersonDraft {
  snowLayers: number;
  loadout: Partial<SnowPersonLoadout>;
}

export interface SnowPersonPersonality {
  title: string;
  tagline: string;
  enthusiasm: number;
  walkSpeed: number;
  bounce: number;
  /**
   * Walked in order from the build circle. The friend treads the whole line, so
   * the trail that opens behind them is the route the child can follow.
   */
  route: readonly Vec3[];
  /** The last point of the route, kept separate because so much reads only it. */
  destination: Vec3;
  /**
   * `null` when every place this friend could open is already open — they stay
   * in the village square rather than walking to somewhere that already exists.
   */
  segmentId: VillageSegmentId | null;
  capabilities: string[];
}

export interface SnowPersonState {
  id: string;
  name: string;
  loadout: Partial<SnowPersonLoadout>;
  personality: SnowPersonPersonality;
  position: Vec3;
  createdAt: number;
}

export interface VillageSegmentState {
  id: VillageSegmentId;
  revealedAt: number;
  revealedBySnowPersonId: string;
}

/**
 * Only the build site needs a deliberate action. Treasures gather themselves, so
 * they never occupy the single action button.
 */
export type InteractionTarget =
  | { kind: "buildSite"; label: string }
  | null;

export type GameMode = "exploring" | "building" | "reveal" | "skating";
