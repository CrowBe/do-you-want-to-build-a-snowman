import type { MaterialModel, Vec3 } from "../../game/types";

/**
 * How each treasure lies when nobody is holding it.
 *
 * `MaterialShape`'s `"rest"` context hands back every model in a neutral
 * orientation — upright, centred on its own origin — and these poses tip it into
 * the snow: a branch lies down, a bucket stands, flowers grow up out of a drift.
 * `lift` is measured from the resting surface to the model's origin, so an item
 * meets whatever it is sitting on instead of floating a fixed distance above it.
 */
export interface RestPose {
  rotation: Vec3;
  lift: number;
  /** Radius of the scuffed snow pressed out around the item. Zero on props. */
  nest: number;
}

const REST_POSES: Record<MaterialModel, RestPose> = {
  // Half-sunk on its side, greens trailing.
  carrot: { rotation: [0.1, 0, 0.06], lift: 0.1, nest: 0.24 },
  // Fallen and settled at a tilt.
  pineCone: { rotation: [0.28, 0, 0.15], lift: 0.19, nest: 0.2 },
  littleStick: { rotation: [0.12, 0, Math.PI / 2 + 0.06], lift: 0.045, nest: 0.19 },
  branch: { rotation: [0.1, 0, Math.PI / 2 - 0.14], lift: 0.06, nest: 0.26 },
  // Washed up and left lying, half-turned by the last water that moved it.
  driftwood: { rotation: [0.06, 0.4, Math.PI / 2 + 0.1], lift: 0.055, nest: 0.24 },
  // Laid down, bristles fanned out.
  broom: { rotation: [0, 0, Math.PI / 2], lift: 0.05, nest: 0.32 },
  woodenSpoon: { rotation: [0.08, 0, Math.PI / 2 + 0.1], lift: 0.05, nest: 0.24 },
  // Dropped brim-down, the way a hat lands.
  woolHat: { rotation: [0.09, 0, -0.07], lift: 0.02, nest: 0.3 },
  bucket: { rotation: [0.06, 0, 0.05], lift: 0.17, nest: 0.34 },
  saucepan: { rotation: [0.05, 0, -0.06], lift: 0.11, nest: 0.32 },
  // Set down the right way up, because you would not put this one down badly.
  cocoaMug: { rotation: [0, 0.5, 0], lift: 0.24, nest: 0.26 },
  // Dropped in a coil, loop settled almost flat. The loop and its tails sit at
  // right angles to each other, so only one of them can lie down: the loop wins,
  // and the tails bunch away under the snow the way dropped fabric does.
  scarf: { rotation: [0.3, 0, 0.22], lift: 0.07, nest: 0.4 },
  // Face-up in a little row, sitting on the snow rather than sunk into it.
  buttons: { rotation: [-Math.PI / 2, 0.3, 0], lift: 0.055, nest: 0.19 },
  bells: { rotation: [-Math.PI / 2, 0.2, 0], lift: 0.09, nest: 0.26 },
  // Landed on one point and stayed there, tilted, still glowing.
  starLantern: { rotation: [0.34, 0.3, 0.22], lift: 0.24, nest: 0.28 },
  // Not dropped at all: growing, with the stems buried.
  winterFlowers: { rotation: [0.05, 0, 0.04], lift: 0.3, nest: 0 },
  // Lying flat where it was left leaning, rope loop uppermost.
  tobogganSlat: { rotation: [0.08, 0.2, Math.PI / 2 - 0.1], lift: 0.05, nest: 0.3 },
  // A loop laid down the way a wreath is: flat, resting on its own greenery.
  orchardGarland: { rotation: [-Math.PI / 2 + 0.12, 0.4, 0], lift: 0.08, nest: 0.3 },
  // Face-up with the tails trailing, because a rosette lands the way it hangs.
  ribbonRosette: { rotation: [-Math.PI / 2 + 0.2, 0.25, 0.1], lift: 0.06, nest: 0.26 },
};

export const getRestPose = (model: MaterialModel) => REST_POSES[model];
