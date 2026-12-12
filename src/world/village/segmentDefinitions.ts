import type {
  MaterialTrait,
  SnowPersonLoadout,
  Vec3,
  VillageSegmentId,
} from "../../game/types";
import { getMaterial } from "../../snowpeople/materials/materialDefinitions";

/**
 * A wall the child can bump into. Every wall in the world is one of these,
 * whether it is the edge of the starting village or the far side of a place
 * that has risen since — which is what lets a segment hang off another segment
 * instead of only off the original boundary.
 */
export interface VillageWall {
  id: string;
  /** `"village"` walls stand from the start; the rest arrive with their segment. */
  owner: VillageSegmentId | "village";
  /** The axis the wall runs along. */
  axis: "x" | "z";
  /** Its fixed coordinate on the other axis. */
  at: number;
  from: number;
  to: number;
}

/** The hole a friend opens in one wall, and where their archway stands in it. */
export interface SegmentGate {
  wall: string;
  from: number;
  to: number;
  position: Vec3;
  rotation: number;
}

export interface VillageSegmentDefinition {
  id: VillageSegmentId;
  name: string;
  shortName: string;
  description: string;
  /** One line of "what you will find there", shown while the path is opening. */
  promise: string;
  /** Traits that make a friend want to open this place. */
  traits: readonly MaterialTrait[];
  /** A place reachable only through another, so the village unfolds in layers. */
  requires?: VillageSegmentId;
  /** Waypoints walked from the build circle; the last one is where they settle. */
  route: readonly Vec3[];
  /**
   * Index into `route` where this place's *own* path starts, for somewhere
   * reached along an existing trail. Omitted means the path is broken from the
   * build circle. Without it a second-layer place would lay a duplicate path
   * over the first one all the way out.
   */
  trailFrom?: number;
  gate: SegmentGate;
  /** Lantern and glow colour for this place's trail and its reveal card. */
  glow: string;
  /** Ground the distant treeline has to keep out of, so nothing grows indoors. */
  clearing: { x: number; z: number; radius: number };
}

const HALF = 14;

/**
 * Walls, laid out so each place is a room with one doorway. A segment's own
 * walls only exist once it has risen, so a far wall can host the next doorway.
 */
export const VILLAGE_WALLS: readonly VillageWall[] = [
  { id: "village-north", owner: "village", axis: "x", at: HALF, from: -HALF, to: HALF },
  { id: "village-south", owner: "village", axis: "x", at: -HALF, from: -HALF, to: HALF },
  { id: "village-east", owner: "village", axis: "z", at: HALF, from: -HALF, to: HALF },
  { id: "village-west", owner: "village", axis: "z", at: -HALF, from: -HALF, to: HALF },

  { id: "glade-far", owner: "woodland-glade", axis: "x", at: 21.2, from: -6, to: 6 },
  { id: "glade-west", owner: "woodland-glade", axis: "z", at: -6, from: 14, to: 21.2 },
  { id: "glade-east", owner: "woodland-glade", axis: "z", at: 6, from: 14, to: 21.2 },

  { id: "market-far", owner: "frostfair-market", axis: "z", at: 21.2, from: -1, to: 11 },
  { id: "market-south", owner: "frostfair-market", axis: "x", at: -1, from: 14, to: 21.2 },
  { id: "market-north", owner: "frostfair-market", axis: "x", at: 11, from: 14, to: 21.2 },

  { id: "harbour-far", owner: "mistlight-harbour", axis: "x", at: -21.2, from: -6, to: 6 },
  { id: "harbour-west", owner: "mistlight-harbour", axis: "z", at: -6, from: -21.2, to: -14 },
  { id: "harbour-east", owner: "mistlight-harbour", axis: "z", at: 6, from: -21.2, to: -14 },

  { id: "hollow-far", owner: "emberlight-hollow", axis: "z", at: -21.2, from: -8.4, to: 3.6 },
  { id: "hollow-north", owner: "emberlight-hollow", axis: "x", at: 3.6, from: -21.2, to: -14 },
  { id: "hollow-south", owner: "emberlight-hollow", axis: "x", at: -8.4, from: -21.2, to: -14 },

  { id: "overlook-far", owner: "starfall-overlook", axis: "x", at: 29.4, from: -5.5, to: 5.5 },
  { id: "overlook-west", owner: "starfall-overlook", axis: "z", at: -5.5, from: 21.2, to: 29.4 },
  { id: "overlook-east", owner: "starfall-overlook", axis: "z", at: 5.5, from: 21.2, to: 29.4 },

  { id: "orchard-far", owner: "snowdrop-orchard", axis: "x", at: 21.2, from: 6.6, to: 14.6 },
  { id: "orchard-west", owner: "snowdrop-orchard", axis: "z", at: 6.6, from: 14, to: 21.2 },
  { id: "orchard-east", owner: "snowdrop-orchard", axis: "z", at: 14.6, from: 14, to: 21.2 },

  // The workshop hangs off the back of the market, in the corner between the
  // market and the village's own eastern wall — which already closes its west
  // side, so it needs no wall of its own there.
  { id: "workshop-far", owner: "candlewick-workshop", axis: "x", at: -12.4, from: 14, to: 21.2 },
  { id: "workshop-east", owner: "candlewick-workshop", axis: "z", at: 21.2, from: -12.4, to: -1 },

  { id: "slopes-far", owner: "sugarloaf-slopes", axis: "z", at: 14.6, from: 22.4, to: 29.4 },
  { id: "slopes-north", owner: "sugarloaf-slopes", axis: "x", at: 29.4, from: 5.5, to: 14.6 },
  { id: "slopes-south", owner: "sugarloaf-slopes", axis: "x", at: 22.4, from: 5.5, to: 14.6 },
];

/**
 * Where a friend goes when there is nothing new left to open: they join the
 * others around the square instead of walking to a place that already exists.
 */
export const VILLAGE_GATHERING_SPOTS: readonly Vec3[] = [
  [-2.6, 0.1, -1.4],
  [2.2, 0.1, -2.6],
  [-1.4, 0.1, 3.4],
  [3.6, 0.1, -0.2],
  [-3.4, 0.1, 1.4],
  [1.2, 0.1, 4.4],
];

export const VILLAGE_SEGMENTS: Record<VillageSegmentId, VillageSegmentDefinition> = {
  "woodland-glade": {
    id: "woodland-glade",
    name: "Whispering Glade",
    shortName: "the northern pines",
    description: "A piney clearing with a frozen pond and rare winter flowers.",
    promise: "Skating ice, a warm little lodge, and flowers that only grow in frost.",
    traits: ["woodland", "strong"],
    // Routes leave the snow circle on their own bearings. Sharing a first leg
    // stacks two trails on the same ground, which reads as one wide mess.
    route: [[-3.0, 0.1, 3.6], [-0.4, 0.1, 8.0], [0, 0.1, 14], [0, 0.1, 18.2]],
    gate: { wall: "village-north", from: -5, to: 5, position: [0, 0, 14], rotation: 0 },
    glow: "#f7d06c",
    clearing: { x: 0, z: 18, radius: 9.5 },
  },
  "frostfair-market": {
    id: "frostfair-market",
    name: "Frostfair Market",
    shortName: "the eastern lane",
    description: "A bright little market full of bunting, stalls, and tinkling treasures.",
    promise: "Bunting, hot spiced apples, and a stall of jingling bells.",
    traits: ["jolly", "fancy"],
    // Threaded between the well and the kitchen garden, then out past the pines.
    route: [
      [-2.2, 0.1, -2.6],
      [3.4, 0.1, 0.2],
      [5.6, 0.1, 1.6],
      [9.9, 0.1, 1.0],
      [14, 0.1, 3.4],
      [17.8, 0.1, 5],
    ],
    gate: { wall: "village-east", from: 0, to: 8, position: [14, 0, 3.4], rotation: Math.PI / 2 },
    glow: "#f6c854",
    clearing: { x: 18, z: 5, radius: 9.5 },
  },
  "mistlight-harbour": {
    id: "mistlight-harbour",
    name: "Mistlight Harbour",
    shortName: "the frozen creek",
    description: "A little harbour locked in ice, with a jetty, a fishing hut, and a lamp that never goes out.",
    promise: "A boat frozen mid-bob, crab pots, and driftwood polished by the sea.",
    traits: ["curious", "strong"],
    route: [[-1.8, 0.1, -4.6], [-0.2, 0.1, -9.0], [0, 0.1, -14], [0, 0.1, -17.8]],
    gate: { wall: "village-south", from: -4, to: 4, position: [0, 0, -14], rotation: Math.PI },
    glow: "#7fd8e8",
    clearing: { x: 0, z: -18, radius: 9.5 },
  },
  "emberlight-hollow": {
    id: "emberlight-hollow",
    name: "Emberlight Hollow",
    shortName: "the warm hollow",
    description: "A sheltered dip where the baker keeps the ovens lit and the cocoa pot full.",
    promise: "A glowing bake-oven, long benches, and mugs of cocoa left out for anyone.",
    traits: ["cozy", "helper"],
    route: [[-8.2, 0.1, -2.6], [-12.4, 0.1, -2.5], [-14, 0.1, -2.4], [-17.6, 0.1, -2.4]],
    gate: { wall: "village-west", from: -5.4, to: 0.6, position: [-14, 0, -2.4], rotation: -Math.PI / 2 },
    glow: "#ff9a4d",
    clearing: { x: -18, z: -2.4, radius: 9.5 },
  },
  "starfall-overlook": {
    id: "starfall-overlook",
    name: "Starfall Overlook",
    shortName: "the ridge above the glade",
    description: "A stargazing terrace high above the pines, where the northern lights come down to meet you.",
    promise: "A brass telescope, standing stones, and star lanterns strung across the sky.",
    traits: ["bright", "curious", "fancy"],
    requires: "woodland-glade",
    route: [
      [-3.0, 0.1, 3.6],
      [-0.4, 0.1, 8.0],
      [0, 0.1, 14],
      [0, 0.1, 18.6],
      [0, 0.1, 21.2],
      [0, 0.1, 25.4],
    ],
    // The glade's own path already runs this far; the new one starts where it ends.
    trailFrom: 3,
    gate: { wall: "glade-far", from: -3.6, to: 3.6, position: [0, 0, 21.2], rotation: 0 },
    glow: "#a8d8ff",
    clearing: { x: 0, z: 26, radius: 9.5 },
  },
  "snowdrop-orchard": {
    id: "snowdrop-orchard",
    name: "Snowdrop Orchard",
    shortName: "the orchard corner",
    description: "A little walled orchard where the fruit trees flower in the frost.",
    promise: "Blossom that opens in the cold, picking ladders, and a hive kept warm all winter.",
    traits: ["cozy", "woodland"],
    // Out through the north-east corner: the only lane left out of the square,
    // threaded between the well, the cottage fences and the northern pines.
    route: [
      [-1.2, 0.1, 0.2],
      [1.7, 0.1, 4.4],
      [3.2, 0.1, 8.8],
      [8.0, 0.1, 11.2],
      [10, 0.1, 14],
      [10, 0.1, 17.8],
    ],
    gate: { wall: "village-north", from: 7.6, to: 12.4, position: [10, 0, 14], rotation: 0 },
    glow: "#f6b9a6",
    clearing: { x: 10.6, z: 18, radius: 7.6 },
  },
  "candlewick-workshop": {
    id: "candlewick-workshop",
    name: "Candlewick Workshop",
    shortName: "the yard behind the market",
    description: "The quiet yard where the fair's lanterns, ribbons and bells are actually made.",
    promise: "Paper lanterns drying on lines, a glue pot on the stove, and ribbon by the reel.",
    traits: ["fancy", "curious"],
    requires: "frostfair-market",
    route: [
      [-2.2, 0.1, -2.6],
      [3.4, 0.1, 0.2],
      [5.6, 0.1, 1.6],
      [9.9, 0.1, 1.0],
      [14, 0.1, 3.4],
      [17.8, 0.1, 5],
      [17.8, 0.1, 1.4],
      [17.8, 0.1, -1],
      [17.8, 0.1, -5.4],
    ],
    // The market's lane already runs this far; the yard's own path starts where
    // the fair ends and turns down the back of the stalls.
    trailFrom: 5,
    gate: { wall: "market-south", from: 16.2, to: 19.4, position: [17.8, 0, -1], rotation: Math.PI },
    glow: "#ffd08a",
    clearing: { x: 18, z: -7, radius: 8.4 },
  },
  "sugarloaf-slopes": {
    id: "sugarloaf-slopes",
    name: "Sugarloaf Slopes",
    shortName: "the sledding run past the ridge",
    description: "A toboggan run cut into the shoulder of the ridge, with a rope tow and a finish flag.",
    promise: "A banked run, sleds waiting at the top, and flags all the way down.",
    traits: ["jolly", "strong"],
    // The furthest thing in the world from the square: through the glade, up
    // over the overlook, and out along the ridge.
    requires: "starfall-overlook",
    route: [
      [-3.0, 0.1, 3.6],
      [-0.4, 0.1, 8.0],
      [0, 0.1, 14],
      [0, 0.1, 18.6],
      [0, 0.1, 21.2],
      [0, 0.1, 25.4],
      [2.6, 0.1, 24.8],
      [5.5, 0.1, 24.8],
      [9.8, 0.1, 25.4],
    ],
    trailFrom: 5,
    gate: { wall: "overlook-east", from: 23.4, to: 26.4, position: [5.5, 0, 24.8], rotation: Math.PI / 2 },
    glow: "#bfe8ff",
    clearing: { x: 10, z: 26, radius: 8 },
  },
};

export const SEGMENT_IDS = Object.keys(VILLAGE_SEGMENTS) as VillageSegmentId[];

/**
 * The places a friend could open right now.
 *
 * A segment drops out for three separate reasons, and all three matter: it is
 * already open, another friend is already on their way to it, or the place it
 * hangs off has not risen yet. Without the second check two friends built in a
 * row both march at the same edge and the loser arrives at a door that is
 * already open.
 */
export const availableSegments = (
  alreadyRevealed: readonly VillageSegmentId[],
  claimed: readonly VillageSegmentId[] = [],
) => SEGMENT_IDS.filter((id) => {
  if (alreadyRevealed.includes(id) || claimed.includes(id)) return false;
  const requires = VILLAGE_SEGMENTS[id].requires;
  return !requires || alreadyRevealed.includes(requires);
});

/**
 * Picks where a finished friend should head, or `null` when there is nowhere
 * new for them to go.
 */
export const selectVillageSegment = (
  loadout: Partial<SnowPersonLoadout>,
  alreadyRevealed: readonly VillageSegmentId[],
  snowPersonIndex: number,
  claimed: readonly VillageSegmentId[] = [],
): VillageSegmentDefinition | null => {
  const options = availableSegments(alreadyRevealed, claimed);
  if (!options.length) return null;

  // The opening story always leads to the skating pond, even with no decorations.
  if (snowPersonIndex === 0 && options.includes("woodland-glade")) return VILLAGE_SEGMENTS["woodland-glade"];
  const traits = Object.values(loadout).flatMap((id) => getMaterial(id).traits);
  const score = (id: VillageSegmentId) =>
    traits.filter((trait) => VILLAGE_SEGMENTS[id].traits.includes(trait)).length;

  // Ties rotate with the build order so a village of similar friends still
  // fans out instead of piling into whichever place is listed first.
  const rotated = options.map((id, index) => ({
    id,
    score: score(id),
    order: (index + snowPersonIndex) % options.length,
  }));
  rotated.sort((left, right) => right.score - left.score || left.order - right.order);

  return VILLAGE_SEGMENTS[rotated[0].id];
};
