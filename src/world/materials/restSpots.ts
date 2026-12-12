import type { RestSurface, SpawnZoneId } from "../../game/types";
import { villageGroundHeight } from "../village/VillageGround";

/**
 * Hand-authored places a treasure can be left.
 *
 * The previous spawner scattered items inside loose rectangles, which put them
 * through cottage walls and floating over the snow. A rest spot instead names a
 * real surface somebody could have set the thing down on — a doorstep, a fence
 * rail, the lip of the well — so an item in an unexpected corner still reads as
 * left behind rather than dropped in by a spawner.
 */
export interface RestSpot {
  x: number;
  z: number;
  /**
   * Height of the resting surface. Omitted for spots on the village snow, where
   * the undulating floor supplies it.
   */
  y?: number;
  /** Which way the item faces, so it leans into whatever it rests against. */
  rotation: number;
  surface: RestSurface;
}

const snow = (x: number, z: number, rotation: number): RestSpot => ({ x, z, rotation, surface: "snow" });
const on = (x: number, y: number, z: number, rotation: number): RestSpot => ({ x, y, z, rotation, surface: "prop" });

/**
 * Spots are grouped by the zone their materials are declared with, and there are
 * comfortably more spots than items in every zone so no two runs look alike.
 */
export const FIRST_CARROT = snow(-2.6, 0.55, 0.6);

export const REST_SPOTS: Record<SpawnZoneId, readonly RestSpot[]> = {
  // The kitchen garden east of the plaza: raised beds, the packed path around
  // them, and the trodden snow just outside the rail.
  garden: [
    FIRST_CARROT,
    on(5.6, 0.22, -2.5, 0.4),
    on(7.12, 0.22, -1.2, -1.1),
    on(6.28, 0.22, -0.85, 2.2),
    on(8.62, 0.15, -2.9, 0.9),
    on(4.95, 0.15, -0.7, -0.4),
    snow(9.4, -2.2, 1.7),
    snow(5.05, -3.85, -0.8),
  ],

  // Tree roots along the pine lines, plus the two woodpiles — firewood is where
  // sticks and cones end up.
  trees: [
    snow(-10.55, -4.85, 0.6),
    snow(-9.85, -1.55, -0.9),
    snow(-11.0, 2.75, 1.4),
    snow(-9.68, 6.3, -0.35),
    snow(10.4, -5.35, 2.1),
    snow(9.74, -1.16, -1.6),
    snow(10.85, 3.7, 0.75),
    snow(9.75, 6.05, 2.6),
    snow(-4.65, 10.05, -0.5),
    snow(-3.08, 10.86, 1.2),
    snow(3.15, 10.7, -1.15),
    snow(5.0, 11.4, 0.3),
    on(-9.2, 0.75, -4.1, 0.18),
    on(9.3, 0.75, 3.4, -1.42),
  ],

  // Around the four cottages: doorsteps, benches, barrel lids, fence rails and
  // the well kerb, with a couple of spots near the child's start so the very
  // first treasure is never far away.
  houses: [
    // Doorsteps. Each sits a clear step out from its cottage wall, so even the
    // widest treasure stands beside the porch instead of clipping into it.
    snow(-6.5, -3.5, 0.25),
    snow(-7.9, -3.55, -0.3),
    snow(8.05, -3.7, 0.4),
    snow(6.75, -3.65, -0.5),
    snow(-7.1, 2.75, 3.0),
    snow(-8.15, 2.65, -2.7),
    snow(8.15, 2.8, 2.85),
    snow(6.85, 2.75, -2.95),
    on(-4.05, 0.58, -5.7, 0.35),
    on(4.15, 0.58, -5.7, -0.4),
    on(-5.35, 0.72, -3.9, 0.4),
    on(9.15, 0.72, -4.4, 1.1),
    on(-4.5, 0.72, -6.2, Math.PI / 2),
    on(4.7, 0.72, -4.6, Math.PI / 2),
    snow(-9.1, 1.45, 0.2),
    // Drawn back off the lane east, which now runs through where this sat.
    snow(9.35, 3.0, -0.2),
    on(3.29, 1.0, 1.79, -0.6),
    on(2.17, 1.0, 2.69, 2.4),
    // Near the child's start, but comfortably outside the gather radius so the
    // first treasure is spotted and walked to rather than collected on frame one.
    snow(-1.9, -5.1, 0.8),
    snow(2.6, -3.9, -0.6),
  ],

  // The glade platform sits a shade above the village floor, so its snow spots
  // carry their own height. Kept off the pond and out of the lodge's footprint.
  woodlandGlade: [
    on(-3.7, 0.02, 17.15, 0.1),
    on(-5.3, 0.02, 19.1, -0.7),
    on(4.7, 0.02, 19.6, 3.0),
    on(1.4, 0.02, 20.4, 1.4),
    on(-2.2, 0.02, 16.2, -1.2),
    on(1.6, 0.02, 14.9, 0.5),
  ],

  // Market stall counters and the swept lane between them.
  frostfairMarket: [
    on(15.9, 1.02, 7.6, 0.5),
    on(19.4, 1.02, 6.4, -0.6),
    on(15.9, 1.02, 1.2, 0.7),
    on(19.5, 1.02, 2.2, -0.5),
    on(17.9, 0.02, 7.4, 1.5),
    on(16.6, 0.02, 2.6, 2.1),
  ],

  // Harbour: crate lids, the jetty deck, the boat's thwart, and the shore ice.
  mistlightHarbour: [
    on(2.4, 0.62, -15.5, 0.9),
    on(3.4, 0.47, -18.6, -0.4),
    on(-2.7, 0.62, -19.4, 1.7),
    on(-4.2, 0.02, -17.3, 2.6),
    on(0.7, 0.02, -16.3, -1.1),
    on(-5.1, 0.02, -19.8, 0.4),
  ],

  // Hollow: the trestle tables, the oven's stone ledge, and the trodden ground.
  emberlightHollow: [
    on(-17.6, 0.57, 1.0, 0.4),
    on(-17.8, 0.57, -5.8, -0.9),
    on(-18.3, 0.85, -2.4, 1.6),
    on(-15.9, 0.02, -3.4, -0.5),
    on(-19.9, 0.62, 0.6, 2.3),
    on(-16.2, 0.02, -6.8, 0.8),
  ],

  // Orchard: the picking ladders' feet, the basket row, and the swept ground
  // between the frost-apple trees.
  snowdropOrchard: [
    on(8.4, 0.02, 15.6, 0.4),
    on(12.9, 0.02, 16.1, -0.9),
    on(9.2, 0.02, 19.8, 1.7),
    on(12.4, 0.02, 20.2, -0.4),
    on(11.1, 0.55, 18.2, 2.2),
    on(7.9, 0.02, 18.6, 0.8),
  ],

  // Workshop: the bench top, the ribbon rack, and the swept yard around them.
  candlewickWorkshop: [
    on(16.0, 0.86, -4.4, 0.5),
    on(19.6, 0.02, -3.2, -0.7),
    on(15.4, 0.02, -8.6, 1.4),
    on(19.8, 0.02, -9.4, -1.1),
    on(17.9, 0.02, -11.2, 0.3),
    on(20.2, 0.62, -6.6, 2.4),
  ],

  // Slopes: the top of the run, the finish, and the sled rack beside them.
  sugarloafSlopes: [
    on(7.2, 0.02, 23.6, 0.6),
    on(13.2, 0.02, 23.4, -0.8),
    on(12.8, 0.02, 28.4, 1.9),
    on(7.6, 0.02, 28.2, -0.5),
    on(10.4, 0.02, 28.8, 0.9),
    on(13.4, 0.48, 26.2, 2.1),
  ],

  // Overlook: the viewing deck and the swept ground between the standing stones.
  starfallOverlook: [
    on(1.4, 0.4, 28.3, 0.3),
    on(-3.0, 0.02, 23.4, -0.8),
    on(2.9, 0.02, 24.6, 1.9),
    on(-1.6, 0.02, 27.4, -1.4),
    on(4.4, 0.02, 26.4, 2.5),
    on(-4.5, 0.02, 24.9, 0.7),
  ],
};

/** Resolves a spot to the world point the item rests on. */
export const restSpotHeight = (spot: RestSpot) => spot.y ?? villageGroundHeight(spot.x, spot.z);
