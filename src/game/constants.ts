export const PLAYER_MOVE_SPEED = 4.8;
export const PLAYER_AIR_CONTROL = 0.45;
export const PLAYER_JUMP_VELOCITY = 5.3;
export const PLAYER_GROUNDED_HEIGHT = 0.28;
export const PLAYER_MODEL_SCALE = 0.76;

/** Treasures gather themselves once the child is this close, with no button press. */
export const MATERIAL_GATHER_DISTANCE = 1.9;
/** How long a gathered treasure takes to arc from the snow into the child's hands. */
export const MATERIAL_GATHER_SECONDS = 0.42;
/** Range over which a resting treasure fades from "part of the scenery" to "come and get me". */
export const MATERIAL_GLOW_FAR = 9;
export const MATERIAL_GLOW_NEAR = 3.2;

/** Tapping a treasure walks the child to it. These keep that walk from getting stuck. */
export const FETCH_STALL_SECONDS = 0.9;
export const FETCH_TIMEOUT_SECONDS = 14;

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
 * How many point lights exist, ever. The count is fixed because three.js keys
 * shader programs on it: mounting one more light recompiles every material in
 * the scene, which is what used to make opening a new place stall for seconds.
 * Lamps claim from the pool instead — see `src/rendering/lightPool.ts`.
 */
export const POINT_LIGHT_BUDGET = 12;

export const MATERIAL_SPAWN_COUNTS = {
  carrot: 2,
  pineCone: 2,
  littleStick: 2,
  branch: 4,
  broom: 2,
  woodenSpoon: 2,
  woolHat: 2,
  bucket: 2,
  saucepan: 2,
  scarf: 2,
  buttons: 2,
  winterFlowers: 2,
  silverButtons: 2,
  driftwood: 2,
  cocoaMug: 2,
  starLantern: 2,
} as const;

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
