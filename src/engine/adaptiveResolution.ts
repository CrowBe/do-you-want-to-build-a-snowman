/**
 * The pixel ratio a frame-time history asks for.
 *
 * A phone that cannot hold the frame rate at full resolution should lose
 * sharpness before it loses smoothness: a slightly soft village is fine, a
 * juddering one is not. The rule is a slow ratchet rather than a thermostat —
 * drop quickly when frames run long, climb back only after a long calm stretch —
 * because flipping resolution back and forth is itself a visible stutter.
 */
export interface ResolutionGovernor {
  /** Feed one frame's duration in seconds; returns the pixel ratio to use now. */
  sample(delta: number): number;
  readonly dpr: number;
}

const SLOW_FRAME = 1 / 48;
const FAST_FRAME = 1 / 58;
const STEP = 0.25;

export function createResolutionGovernor(
  [floor, ceiling]: readonly [number, number],
  { dropAfter = 1.2, raiseAfter = 6 } = {},
): ResolutionGovernor {
  let dpr = ceiling;
  // Smoothed frame time, so one hitch (a shader compile, a GC) is not a trend.
  let average = 1 / 60;
  let slowFor = 0;
  let fastFor = 0;

  return {
    get dpr() {
      return dpr;
    },
    sample(delta) {
      // A stalled tab or a breakpoint is not a slow device.
      if (delta <= 0 || delta > 0.5) return dpr;
      average += (delta - average) * 0.1;

      if (average > SLOW_FRAME) {
        slowFor += delta;
        fastFor = 0;
      } else if (average < FAST_FRAME) {
        fastFor += delta;
        slowFor = 0;
      } else {
        slowFor = 0;
        fastFor = 0;
      }

      if (slowFor > dropAfter && dpr > floor) {
        dpr = Math.max(floor, dpr - STEP);
        slowFor = 0;
        // Judge the new resolution on its own frames, not the old one's.
        average = 1 / 60;
      } else if (fastFor > raiseAfter && dpr < ceiling) {
        dpr = Math.min(ceiling, dpr + STEP);
        fastFor = 0;
      }
      return dpr;
    },
  };
}
