import { MathUtils, type Group, type Mesh, type MeshBasicMaterial } from "three";
import { defineFrameRuntime } from "../../engine";

/**
 * Every piece of scenery currently pushing itself up out of the snow.
 *
 * A place is 30 to 40 rising pieces, and with the whole world open around 170
 * have risen at some point in the session. Each used to own a `useFrame` and
 * call `Date.now()` inside it; they settle within two seconds but the
 * subscriptions stayed for the rest of the run, so a finished village carried
 * 170 frame callbacks that each did nothing but re-read the clock and return.
 *
 * This is the fourth of the per-frame runtimes that sit outside the store,
 * alongside `playerRuntime`, `gatherRuntime` and `trailRuntime`: a plain module
 * nothing subscribes to, with one component — `RisingPieces` in `segmentKit` —
 * owning the clock. A piece drops out of the registry the moment it lands, so
 * the registry is empty in a settled village and the driver leaves immediately.
 */

interface RisingPiece {
  group: Group;
  /** The puff ring, if this piece throws one. Its material is its own. */
  ring: Mesh | null;
  /** Where the piece comes to rest. */
  restY: number;
  delay: number;
  revealedAt: number;
  spin: number;
  puff: number;
}

/** How long after its delay a piece is fully up, its puff gone, and done. */
const SETTLED_AFTER = 1.7;

const pieces = new Set<RisingPiece>();

/** Put a piece where it has landed and take it out of the registry. */
function settle(piece: RisingPiece) {
  piece.group.position.y = piece.restY;
  piece.group.scale.set(1, 1, 1);
  piece.group.rotation.y = 0;
  if (piece.ring) piece.ring.visible = false;
  pieces.delete(piece);
}

export const risingRuntime = defineFrameRuntime("rising", {
  /** Returns the deregistration, so a piece leaves when it unmounts. */
  register(piece: RisingPiece) {
    pieces.add(piece);
    return () => {
      pieces.delete(piece);
    };
  },

  get count() {
    return pieces.size;
  },

  /**
   * One clock read for every piece in the world, rather than one each.
   *
   * The animation itself is unchanged: a piece overshoots slightly and settles,
   * unwinds a little spin on the way up, and throws a ring of disturbed snow
   * outwards as it lands — the three things that separate "rose out of the
   * ground" from "faded in".
   */
  advance(now: number) {
    for (const piece of pieces) {
      const elapsed = Math.max(0, (now - piece.revealedAt) / 1000 - piece.delay);
      if (elapsed > SETTLED_AFTER) {
        settle(piece);
        continue;
      }

      const progress = Math.min(1, elapsed / 0.85);
      const eased = 1 - (1 - progress) ** 3;
      // A breath of overshoot at the top of the push, gone by the time it rests.
      const overshoot = Math.sin(progress * Math.PI) * 0.08;

      piece.group.position.y = piece.restY - (1 - eased) * 1.8;
      piece.group.scale.set(
        0.72 + eased * 0.28 + overshoot,
        Math.max(0.05, eased * (1 + overshoot)),
        0.72 + eased * 0.28 + overshoot,
      );
      piece.group.rotation.y = (1 - eased) * piece.spin;

      if (piece.ring) {
        const life = MathUtils.clamp((elapsed - 0.42) / 0.8, 0, 1);
        piece.ring.visible = life > 0 && life < 1;
        const spread = piece.puff * (0.35 + life * 1.7);
        piece.ring.scale.set(spread, spread, spread);
        (piece.ring.material as MeshBasicMaterial).opacity = (1 - life) * 0.45;
      }
    }
  },

  reset() {
    pieces.clear();
  },
});
