/**
 * Walking pace, taken down 20% from where it started: the village is small
 * enough that the old speed crossed it before the eye had finished looking at
 * it, and treasures gather on proximity, so a slower walk is also a wider net.
 */
export const PLAYER_MOVE_SPEED = 3.84;
export const PLAYER_AIR_CONTROL = 0.45;
export const PLAYER_JUMP_VELOCITY = 5.3;
/**
 * Her body, as the physics sees it: an upright cylinder on her soles. A deck or
 * a jetty this low is stepped onto; anything taller is a wall, or a jump.
 */
export const PLAYER_SHAPE = { radius: 0.24, height: 1.12, stepHeight: 0.45 } as const;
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
export const SNOWPERSON_WALK_SPEED = 2.16;
export const SNOWPERSON_REVEAL_SECONDS = 2.4;
export const SNOWPERSON_WORLD_SCALE = 0.72;
export const SNOWPERSON_DRAFT_SCALE = 0.68;
export const SNOW_LAYERS_REQUIRED = 3;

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

/**
 * How the village is lit, framed and rendered lives in
 * `src/rendering/villageStage.ts` instead of here: those numbers are one
 * description the harness reads whole, not loose tuning knobs.
 */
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
