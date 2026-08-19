/**
 * Walking pace, taken down 20% from where it started: the village is small
 * enough that the old speed crossed it before the eye had finished looking at
 * it, and treasures gather on proximity, so a slower walk is also a wider net.
 */
export const PLAYER_MOVE_SPEED = 3.84;
export const PLAYER_AIR_CONTROL = 0.45;
export const PLAYER_JUMP_VELOCITY = 5.3;
export const PLAYER_GROUNDED_HEIGHT = 0.28;
export const PLAYER_MODEL_SCALE = 0.76;

/** Treasures gather themselves once the child is this close, with no button press. */
export const MATERIAL_GATHER_DISTANCE = 1.9;
/** How long a newly produced treasure takes to settle into the snow. */
export const MATERIAL_ARRIVE_SECONDS = 0.55;
/** How long a gathered treasure takes to arc from the snow into the child's hands. */
export const MATERIAL_GATHER_SECONDS = 0.42;
/** Range over which a resting treasure fades from "part of the scenery" to "come and get me". */
export const MATERIAL_GLOW_FAR = 9;
export const MATERIAL_GLOW_NEAR = 3.2;

/** Tapping a treasure walks the child to it. These keep that walk from getting stuck. */
export const FETCH_STALL_SECONDS = 0.9;
/** Scaled with the walking pace, so the same walks still finish in time. */
export const FETCH_TIMEOUT_SECONDS = 17.5;

export const SNOWPERSON_BUILD_DISTANCE = 2.8;
export const SNOWPERSON_WALK_SPEED = 1.08;
export const SNOWPERSON_REVEAL_SECONDS = 2.4;
export const SNOWPERSON_WORLD_SCALE = 0.72;
export const SNOWPERSON_DRAFT_SCALE = 0.68;
export const SNOW_LAYERS_REQUIRED = 3;

export const CAMERA_DISTANCE = 12.2;
export const CAMERA_HEIGHT = 8.6;
export const CAMERA_LOOK_HEIGHT = 1.05;
export const CAMERA_SMOOTHING = 4.8;
export const CAMERA_INITIAL_YAW = Math.PI - 0.55;
export const CAMERA_MIN_DISTANCE = 6.4;
export const CAMERA_MAX_DISTANCE = 15.5;
export const CAMERA_MIN_HEIGHT = 5.6;
export const CAMERA_MAX_HEIGHT = 12.6;
/**
 * Portrait phones see a narrow slice of the world, so the frame is opened up by
 * lifting the aim point rather than by pushing the camera back — pulling back
 * shrinks the child on the screen where she is already smallest.
 */
export const CAMERA_PORTRAIT_DISTANCE_BOOST = 0.06;
export const CAMERA_PORTRAIT_HEIGHT_BOOST = 0.6;
export const CAMERA_PORTRAIT_LOOK_LIFT = 0.9;
/** Raising the camera also draws it in, so a top-down angle does not shrink the child. */
export const CAMERA_PITCH_PULL_IN = 0.18;
/**
 * Camera gesture sensitivities, all taken down 10% from where they started: a
 * drag that used to swing the village round now moves it about a tenth less, so
 * a thumb-flick reads as a look rather than a spin.
 */
export const CAMERA_ORBIT_SENSITIVITY = 0.0045;
export const CAMERA_PITCH_SENSITIVITY = 0.0117;
export const CAMERA_ZOOM_SENSITIVITY = 0.0072;
/** Pinch distance is in pixels, the same units the wheel delta arrives in. */
export const CAMERA_PINCH_SENSITIVITY = 1.71;
/**
 * One thumb cannot steer and orbit at once, so the camera swings itself behind a
 * thumb-steered child. It waits out deliberate look-arounds first.
 */
export const CAMERA_AUTO_ALIGN_DELAY = 1.1;
export const CAMERA_AUTO_ALIGN_RATE = 1.7;

export const WORLD_HALF_SIZE = 14;
/**
 * Half-size of the floor the whole world stands on.
 *
 * The village square used to be the only solid ground, and every place opened
 * since brought its own slab — which left the snow between and around them
 * looking walkable and being nothing at all: a friend setting off opened a gate
 * in the boundary, and a child who followed them out and stepped off the path
 * fell out of the world. The floor now reaches past the furthest place there
 * is, and where she may actually go is decided by the boundary walls alone.
 */
export const WORLD_FLOOR_HALF_SIZE = 32;

/**
 * How many point lights exist, ever. The count is fixed because three.js keys
 * shader programs on it: mounting one more light recompiles every material in
 * the scene, which is what used to make opening a new place stall for seconds.
 * Lamps claim from the pool instead — see `src/rendering/lightPool.ts`.
 */
export const POINT_LIGHT_BUDGET = 12;

/**
 * What is already lying in the village when a run starts.
 *
 * Deliberately thin. The old opening scattered thirty-two treasures, which was
 * both the whole game's supply and its ceiling: four snow friends' worth of
 * arms and then nothing, ever. The village keeps producing now (see the tick
 * settings below), so the opening kit only has to furnish the first friend or
 * two and leave the rest to be found.
 *
 * Exactly one decorative treasure is here — the buttons — because the finishing
 * touch is meant to be the thing you go somewhere to fetch.
 */
export const MATERIAL_STARTING_KIT = {
  carrot: 1,
  pineCone: 1,
  littleStick: 1,
  branch: 2,
  broom: 1,
  woodenSpoon: 1,
  woolHat: 1,
  bucket: 1,
  saucepan: 1,
  buttons: 1,
} as const;

/**
 * Relative odds of a treasure being the one that turns up next, once the
 * village decides something should.
 *
 * Weights are read straight against each other: a branch at 10 arrives five
 * times as often as jingle bells at 2. Decorative accessories sit at the bottom
 * on purpose, and the ones from the far places sit lower still — a garland is
 * worth walking to the orchard for only if it is not also lying by the well.
 */
export const MATERIAL_SPAWN_WEIGHTS = {
  carrot: 8,
  pineCone: 7,
  littleStick: 7,
  branch: 10,
  broom: 7,
  woodenSpoon: 7,
  woolHat: 6,
  bucket: 6,
  saucepan: 5,
  scarf: 3,
  buttons: 3,
  winterFlowers: 2,
  silverButtons: 2,
  driftwood: 6,
  cocoaMug: 5,
  starLantern: 2,
  tobogganSlat: 5,
  orchardGarland: 2,
  ribbonRosette: 2,
} as const;

/**
 * How the village keeps producing treasures.
 *
 * A tick either spawns one thing or makes the next tick likelier: the chance
 * starts at `MATERIAL_SPAWN_BASE_CHANCE` and climbs by `..._CHANCE_STEP` every
 * time nothing appears, then resets. So a quiet spell is self-correcting rather
 * than a run of bad luck the player has to sit through, and a lucky one cannot
 * carpet the village — that is what the cap is for.
 */
export const MATERIAL_SPAWN_TICK_SECONDS = 3.5;
export const MATERIAL_SPAWN_BASE_CHANCE = 0.2;
export const MATERIAL_SPAWN_CHANCE_STEP = 0.12;
/**
 * How many treasures may be lying about at once. The cap holds until the child
 * picks something up, which is what turns "wait for more" into "go and collect".
 * It rises with each place opened, so a village three times the size is not
 * being fed at a starting village's rate.
 */
export const MATERIAL_WORLD_CAP = 14;
export const MATERIAL_WORLD_CAP_PER_PLACE = 3;
/**
 * A slot the child cannot currently fill counts for this much more when the
 * village picks what to produce. Being out of arms is the one shortage that
 * actually stops play, so the village notices and leans that way — without ever
 * refusing to produce anything else.
 */
export const MATERIAL_SCARCITY_BOOST = 3.5;
/**
 * Nothing appears within this of the child. A treasure that materialises inside
 * the gather radius collects itself out of thin air; one that pops into view
 * two paces ahead reads as a bug rather than a find.
 */
export const MATERIAL_SPAWN_CLEARANCE = 7;

export const BUILD_SITE_POSITION = [-5.4, 0, -0.8] as const;
export const PLAYER_START_POSITION = [0, 0.12, -2.4] as const;

export const VILLAGE_PALETTE = {
  sky: "#9bd4eb",
  /** Hazy band the distant ridges and the far snowfield dissolve into. */
  horizon: "#dfeef4",
  snow: "#f7fbff",
  snowShadow: "#c9e2ee",
  /** Trodden snow, not bare earth: trails read as worn rather than muddy. */
  path: "#ded9cd",
  navy: "#17334d",
  berry: "#d94b5f",
  pine: "#326b58",
  gold: "#f7bd52",
  blue: "#4e91c8",
  cream: "#fff4d8",
} as const;
