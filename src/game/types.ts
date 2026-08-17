export type Vec3 = readonly [number, number, number];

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
  | "broom"
  | "woodenSpoon"
  | "woolHat"
  | "bucket"
  | "saucepan"
  | "scarf"
  | "buttons"
  | "bells"
  | "winterFlowers";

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
}

export type VillageSegmentId = "woodland-glade" | "frostfair-market";

export type SpawnZoneId = "garden" | "trees" | "houses" | "woodlandGlade" | "frostfairMarket";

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
  destination: Vec3;
  segmentId: VillageSegmentId;
  capabilities: string[];
}

export interface SnowPersonState {
  id: string;
  name: string;
  loadout: SnowPersonLoadout;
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

export type GameMode = "exploring" | "building" | "reveal";
