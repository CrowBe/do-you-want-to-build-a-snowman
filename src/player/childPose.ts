/**
 * How the child is standing this frame.
 *
 * The old walk was one sine wave: arms one way, legs the other, and a bob. It
 * reads as a toy being waggled, because everything in it is in phase with
 * everything else and nothing follows anything. A body that reads as *walking*
 * is mostly made of the parts that lag — the knee that folds while the foot is
 * carried through, the shoulders that turn against the hips, the head that
 * holds its own line while the shoulders turn under it, the plait that arrives
 * a beat after the head it hangs off.
 *
 * All of that is arithmetic on one phase angle, so it lives here as a pure
 * function rather than inside a frame callback: `Player` advances the phase and
 * hands the result to the named joints in `ChildModel`, and the shape of the
 * walk can be checked in a test rather than by squinting at it.
 *
 * Angles are radians in the model's own frame, which faces **+z**. So a
 * positive rotation about x swings a limb *backwards*, and the signs below are
 * chosen against that.
 */

const clamp01 = (value: number) => (value < 0 ? 0 : value > 1 ? 1 : value);
const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

/** How far the legs swing at a full walking pace. */
const LEG_SWING = 0.6;
/** Peak knee fold as the foot is carried through, and the softness under weight. */
const KNEE_CARRY = 0.92;
const KNEE_STANCE = 0.07;
/** The ankle rolls off the toe as the foot leaves the ground. */
const TOE_OFF = 0.42;
const ARM_SWING = 0.52;
/** An arm hanging straight is a mannequin's; the elbow closes as the hand comes forward. */
const ELBOW_REST = 0.18;
const ELBOW_CARRY = 0.52;
/** Hips and shoulders turn against each other — the counter-rotation of a real gait. */
const HIP_TWIST = 0.15;
const TORSO_TWIST = 0.21;
const TORSO_PITCH = 0.07;
/** Rise and fall of the pelvis: highest over the stance leg, lowest at each footfall. */
const BOB = 0.045;
/**
 * Lean is airborne only. A walk used to pitch her forward and bank her into
 * every turn, and a rolling side-to-side sway went with it — which is fine on a
 * character you watch and wrong on one the camera rides: the whole village
 * rocked and tilted behind her as she walked, and a chase camera turns her lean
 * into the horizon's. She now walks upright and travels straight, and the walk
 * reads off the legs, the counter-turning torso and the bob instead.
 */
const AIR_PITCH = 0.1;
/** The head still leads a turn — that is a look, not a lean. */
const HEAD_LEAD = 0.34;
const HEAD_LEAD_LIMIT = 0.44;
const HEAD_STEADY = 0.62;
/** Standing still is not standing frozen: breath, and the odd shift of weight. */
const IDLE_BREATH_RATE = 1.5;
const IDLE_SWAY = 0.012;
/** Airborne: knees come up, arms come out. */
const AIR_TUCK = 0.55;
const AIR_KNEE = 0.75;
const AIR_ARM_RAISE = 0.85;
const AIR_ARM_SPREAD = 0.42;
/** How far a scarf tail or a plait is dragged behind a walk. */
const TRAIL_DRAG = 0.36;

const BLINK_GAP_SECONDS = 3.6;
const BLINK_SECONDS = 0.15;

export interface PoseInput {
  /** Walk-cycle phase in radians. `Player` advances it with the stride. */
  stride: number;
  /** 0 standing, 1 walking at full pace. */
  gait: number;
  /** Smoothed turn rate, radians per second, positive turning to her left. */
  turn: number;
  /** 0 on the ground, 1 fully airborne. */
  air: number;
  /** Seconds since the run began, for the things that are not on the stride. */
  time: number;
}

/** A shoulder and the elbow hanging off it. */
export interface ArmPose {
  swing: number;
  bend: number;
  spread: number;
}

/** A hip, the knee below it, and the ankle below that. */
export interface LegPose {
  swing: number;
  knee: number;
  ankle: number;
}

export interface ChildPose {
  leanPitch: number;
  leanRoll: number;
  lift: number;
  sway: number;
  hipTwist: number;
  torsoTwist: number;
  torsoPitch: number;
  headYaw: number;
  headPitch: number;
  headRoll: number;
  arms: { left: ArmPose; right: ArmPose };
  legs: { left: LegPose; right: LegPose };
  /** Chest rise, ±1, for the breath at idle. */
  breath: number;
  /** 0 eyes open, 1 eyes shut. */
  blink: number;
  /** What the scarf tail, the plaits and the bobble swing by. */
  trail: number;
}

/**
 * Blinks, spaced by a gap that wanders so they never land on a metronome.
 *
 * Exported because it is the one part of the pose with no phase to test it
 * against: it has to be checked over time rather than at an instant.
 */
export const blinkAmount = (time: number) => {
  const gap = BLINK_GAP_SECONDS + Math.sin(time * 0.23) * 1.3;
  const since = time % gap;
  if (since > BLINK_SECONDS) return 0;
  return Math.sin((since / BLINK_SECONDS) * Math.PI);
};

/** One leg, from a phase angle. `side` is -1 for her left, +1 for her right. */
const legPose = (phase: number, side: number, walking: number, air: number): LegPose => {
  const step = Math.sin(phase);
  const swing = -LEG_SWING * step * walking;
  // The knee folds only one way, and folds most while the foot is being carried
  // through under her — never while that leg is taking her weight.
  const knee = (KNEE_CARRY * Math.max(0, Math.cos(phase)) + KNEE_STANCE) * walking;
  // The ankle keeps the sole roughly flat, then rolls off the toe at push-off.
  const ankle =
    -swing * 0.36 - knee * 0.42 + TOE_OFF * Math.max(0, Math.sin(phase - 1.1)) * walking;

  return {
    swing: swing - (AIR_TUCK + side * 0.12) * air,
    knee: knee + AIR_KNEE * air,
    ankle: ankle * (1 - air),
  };
};

/** One arm, from the phase of the leg it is opposite to. */
const armPose = (phase: number, side: number, walking: number, air: number, idle: number): ArmPose => {
  const step = Math.sin(phase);
  const swing = ARM_SWING * step * walking;
  // Hands close towards her as they come forward, and hang nearly straight
  // behind — an arm that swings rigid reads as a doll's.
  const bend = ELBOW_REST + ELBOW_CARRY * Math.max(0, -step) * walking;

  return {
    swing: swing - AIR_ARM_RAISE * air,
    bend: bend + 0.3 * air,
    // Arms drift a little out from the body when she is off the ground, and
    // breathe in and out at rest.
    spread: side * (AIR_ARM_SPREAD * air + 0.02 * idle * Math.sin(phase * 0.5)),
  };
};

/**
 * The whole body, from the stride phase and how she is moving.
 *
 * Everything scales by `gait` and `air` rather than switching on them, so a
 * walk starting, stopping, or leaving the ground is a blend and never a snap.
 */
export const childPose = (input: PoseInput): ChildPose => {
  const gait = clamp01(input.gait);
  const air = clamp01(input.air);
  const walking = gait * (1 - air);
  const idle = 1 - gait;
  const phase = input.stride;
  const step = Math.sin(phase);

  const breath = Math.sin(input.time * IDLE_BREATH_RATE);
  const turn = clamp(input.turn, 2.4);

  // Shoulders turn one way as the hips turn the other. Without this the whole
  // torso is a single block being carried along by the legs.
  const hipTwist = HIP_TWIST * step * walking;
  const torsoTwist = -TORSO_TWIST * step * walking;
  // Highest over the stance leg, lowest at each footfall: cos² peaks twice a
  // cycle, which is the two steps a cycle actually contains.
  const lift = BOB * Math.cos(phase) ** 2 * walking;
  // Nothing on the stride moves her sideways: what is left is the slow shift of
  // weight while she is standing about.
  const sway = IDLE_SWAY * Math.sin(input.time * 0.62) * idle;

  const leanPitch = AIR_PITCH * air;
  const leanRoll = IDLE_SWAY * 1.6 * Math.sin(input.time * 0.44) * idle;

  return {
    leanPitch,
    leanRoll,
    lift,
    sway,
    hipTwist,
    torsoTwist,
    torsoPitch: TORSO_PITCH * Math.cos(phase * 2) * walking + 0.014 * breath * idle,
    // She looks where she is turning. Her body no longer leans, so the head has
    // nothing to unwind on the ground — only the pitch of a jump.
    headYaw: -torsoTwist * 0.55 + clamp(turn * HEAD_LEAD, HEAD_LEAD_LIMIT),
    headPitch: -leanPitch * HEAD_STEADY + 0.02 * Math.cos(phase * 2) * walking + 0.03 * breath * idle,
    headRoll: -leanRoll * 0.4,
    arms: {
      left: armPose(phase, -1, walking, air, idle),
      right: armPose(phase + Math.PI, 1, walking, air, idle),
    },
    legs: {
      // Opposite the arm above it: her left leg leads while her right arm does.
      left: legPose(phase, -1, walking, air),
      right: legPose(phase + Math.PI, 1, walking, air),
    },
    breath,
    blink: blinkAmount(input.time),
    // Dragged behind the walk, and swinging slower than the stride and a beat
    // behind it, so what hangs off her lags rather than pumping along in time.
    trail:
      TRAIL_DRAG * walking +
      Math.sin(phase * 0.5 - 0.9) * (0.16 * walking + 0.035) -
      turn * 0.12 -
      air * 0.22,
  };
};
