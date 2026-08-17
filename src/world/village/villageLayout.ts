/**
 * Where the fixed things in the starting village stand.
 *
 * This is data rather than JSX so the routes a friend walks can be checked
 * against it. A path that clips a cottage corner or grows a lamp post out of
 * its middle is the kind of thing that is invisible in a diff and obvious the
 * moment somebody walks it, so `trailPath.test.ts` reads this list and asserts
 * every authored route stays clear.
 */

export type HouseSpec = {
  position: readonly [number, number, number];
  rotation?: number;
  wallColor: string;
  roofColor: string;
  doorColor: string;
  variant: 0 | 1 | 2 | 3;
};

export const HOUSES: readonly HouseSpec[] = [
  { position: [-7.2, 0, -5.5], wallColor: "#e9c987", roofColor: "#ca4459", doorColor: "#39745e", variant: 0 },
  { position: [7.4, 0, -5.7], wallColor: "#b9d9e4", roofColor: "#3f80b3", doorColor: "#ca5c55", variant: 1 },
  { position: [-7.5, 0, 4.7], rotation: Math.PI, wallColor: "#e8b8ac", roofColor: "#775082", doorColor: "#39745e", variant: 2 },
  { position: [7.5, 0, 4.8], rotation: Math.PI, wallColor: "#c9d59a", roofColor: "#ca6747", doorColor: "#4b7191", variant: 3 },
];

/**
 * The pine border. Four of these used to stand in what are now the lanes east
 * and west out of the village, so they have been drawn back off those routes.
 */
export const TREES: readonly (readonly [number, number, number, number])[] = [
  [-11.4, 0, -5.5, 0.95], [-11.1, 0, 0.6, 1.08], [-12.0, 0, 3.4, 0.83],
  [-10.7, 0, 6.3, 1.14], [11.2, 0, -5.9, 0.92], [10.7, 0, -1.3, 1.08],
  [12.0, 0, 4.4, 0.86], [10.5, 0, 6.4, 1.13], [-5.3, 0, 10.8, 1.02],
  [-2.4, 0, 12.3, 0.9], [2.5, 0, 11.4, 1.12], [5.6, 0, 12.1, 0.88],
];

export const LANTERNS: readonly (readonly [number, number, number])[] = [
  // Beside the lanes rather than in them: all three used to stand where a
  // route out of the village now runs.
  [2.6, -5.4, 2.9],
  [4.2, -3.0, 2.75],
  [-4.6, 6.6, -0.3],
];

/**
 * A footprint a path must not run through. Boxes for anything built square;
 * `round` for the things that are actually circular, whose corners a box would
 * over-claim by nearly half — which matters when a lane has to thread past the
 * well.
 */
export interface VillageObstacle {
  label: string;
  x: number;
  z: number;
  halfWidth: number;
  halfDepth: number;
  round?: boolean;
}

const houseObstacles: VillageObstacle[] = HOUSES.map((house, index) => ({
  label: `cottage ${index}`,
  x: house.position[0],
  z: house.position[2],
  // Body plus its foundation stones, which stand a little proud of the walls.
  halfWidth: 1.85,
  halfDepth: 1.7,
}));

const treeObstacles: VillageObstacle[] = TREES.map(([x, , z]) => ({
  label: `pine ${x},${z}`,
  x,
  z,
  halfWidth: 0.4,
  halfDepth: 0.4,
}));

const lanternObstacles: VillageObstacle[] = LANTERNS.map(([x, z]) => ({
  label: `lantern ${x},${z}`,
  x,
  z,
  // The lamp hangs off an arm, so the post is not the whole of it.
  halfWidth: 0.7,
  halfDepth: 0.7,
}));

export const VILLAGE_OBSTACLES: readonly VillageObstacle[] = [
  ...houseObstacles,
  ...treeObstacles,
  ...lanternObstacles,
  { label: "kitchen garden", x: 6.7, z: -1.9, halfWidth: 2.15, halfDepth: 1.6 },
  { label: "well", x: 2.7, z: 2.2, halfWidth: 1.12, halfDepth: 1.12, round: true },
  { label: "bench west", x: -3.7, z: -5.7, halfWidth: 0.8, halfDepth: 0.3 },
  { label: "bench east", x: 3.7, z: -5.7, halfWidth: 0.8, halfDepth: 0.3 },
  { label: "fence south-west", x: -4.5, z: -5.4, halfWidth: 0.15, halfDepth: 1.7 },
  { label: "fence south-east", x: 4.7, z: -5.6, halfWidth: 0.15, halfDepth: 1.7 },
  { label: "fence north-west", x: -5.9, z: 7.8, halfWidth: 1.7, halfDepth: 0.15 },
  { label: "fence north-east", x: 5.9, z: 7.8, halfWidth: 1.7, halfDepth: 0.15 },
  { label: "fence cottage north-west", x: -7.3, z: 8.5, halfWidth: 1.8, halfDepth: 0.15 },
  { label: "fence cottage north-east", x: 7.4, z: 8.6, halfWidth: 1.8, halfDepth: 0.15 },
  { label: "barrels", x: -5.1, z: -4.1, halfWidth: 0.6, halfDepth: 0.5 },
  { label: "barrel east", x: 9.15, z: -4.4, halfWidth: 0.3, halfDepth: 0.3 },
  { label: "log pile west", x: -9.2, z: -4.1, halfWidth: 0.5, halfDepth: 0.5 },
  { label: "log pile east", x: 9.3, z: 3.4, halfWidth: 0.5, halfDepth: 0.5 },
];

/** Distance from a point to the edge of an obstacle; 0 when inside it. */
export const clearanceFrom = (obstacle: VillageObstacle, x: number, z: number) => {
  if (obstacle.round) {
    return Math.max(0, Math.hypot(x - obstacle.x, z - obstacle.z) - obstacle.halfWidth);
  }
  const dx = Math.max(0, Math.abs(x - obstacle.x) - obstacle.halfWidth);
  const dz = Math.max(0, Math.abs(z - obstacle.z) - obstacle.halfDepth);
  return Math.hypot(dx, dz);
};
