/**
 * Static boxes and one walking character, as plain arithmetic.
 *
 * A game built on this harness needs a body that walks, jumps, lands on a deck
 * and stops at a wall, and a world made of fixed boxes turned about the
 * vertical. That is the whole of it: no stacking, no rolling, no dynamic
 * bodies. A general physics engine shipped two megabytes of WebAssembly for it,
 * so this is the part of one that the game actually uses, written as pure
 * functions so the feel is tested rather than eyeballed.
 *
 * Boxes only ever turn about Y. Anything else is a slope, and nothing here has
 * one; `boxFromWorld` refuses a tilted box rather than quietly flattening it.
 */

/** A fixed box, turned about the vertical. */
export interface ColliderBox {
  x: number;
  y: number;
  z: number;
  hx: number;
  hy: number;
  hz: number;
  /** cos and sin of the yaw, stored rather than recomputed every step. */
  cos: number;
  sin: number;
}

/** An upright cylinder standing on its feet: `position.y` is the soles. */
export interface CharacterShape {
  radius: number;
  height: number;
  /** A ledge this high or lower is stepped onto rather than walked into. */
  stepHeight: number;
}

export interface CharacterBody {
  position: { x: number; y: number; z: number };
  velocity: { x: number; y: number; z: number };
  grounded: boolean;
}

export interface PhysicsProfile {
  gravity: number;
  /** Fixed step, in seconds. Frames are cut into whole steps of this. */
  timeStep: number;
  /** Velocity loses `damping * dt` of itself per step, the usual linear damping. */
  damping: number;
}

export function makeBox(
  position: readonly [number, number, number],
  half: readonly [number, number, number],
  yaw = 0,
): ColliderBox {
  return {
    x: position[0],
    y: position[1],
    z: position[2],
    hx: half[0],
    hy: half[1],
    hz: half[2],
    cos: Math.cos(yaw),
    sin: Math.sin(yaw),
  };
}

/** A mutable set of boxes; `add` returns its own removal. */
export function createColliderSet() {
  const boxes = new Set<ColliderBox>();
  return {
    add(box: ColliderBox) {
      boxes.add(box);
      return () => {
        boxes.delete(box);
      };
    },
    get boxes(): Iterable<ColliderBox> {
      return boxes;
    },
    get size() {
      return boxes.size;
    },
  };
}
export type ColliderSet = ReturnType<typeof createColliderSet>;

/** Into the box's own frame, on the ground plane. */
const toLocal = (box: ColliderBox, x: number, z: number) => {
  const dx = x - box.x;
  const dz = z - box.z;
  // Inverse of a turn by yaw about +Y (three.js convention).
  return { lx: dx * box.cos - dz * box.sin, lz: dx * box.sin + dz * box.cos };
};

const toWorld = (box: ColliderBox, lx: number, lz: number) => ({
  x: lx * box.cos + lz * box.sin,
  z: -lx * box.sin + lz * box.cos,
});

/** How far the circle overlaps the box's footprint, as a push out of it, or null. */
export function footprintPush(box: ColliderBox, x: number, z: number, radius: number) {
  const { lx, lz } = toLocal(box, x, z);
  const cx = Math.max(-box.hx, Math.min(box.hx, lx));
  const cz = Math.max(-box.hz, Math.min(box.hz, lz));
  const dx = lx - cx;
  const dz = lz - cz;
  const distSq = dx * dx + dz * dz;
  if (distSq >= radius * radius) return null;

  let px: number;
  let pz: number;
  if (distSq > 1e-12) {
    const dist = Math.sqrt(distSq);
    px = (dx / dist) * (radius - dist);
    pz = (dz / dist) * (radius - dist);
  } else {
    // The centre is inside the footprint: out along the nearer face.
    const outX = box.hx - Math.abs(lx);
    const outZ = box.hz - Math.abs(lz);
    if (outX < outZ) {
      px = Math.sign(lx || 1) * (outX + radius);
      pz = 0;
    } else {
      px = 0;
      pz = Math.sign(lz || 1) * (outZ + radius);
    }
  }
  return toWorld(box, px, pz);
}

const top = (box: ColliderBox) => box.y + box.hy;
const bottom = (box: ColliderBox) => box.y - box.hy;

/**
 * One fixed step of a walking body.
 *
 * Horizontal velocity is the caller's to set each frame (the stick decides it);
 * vertical velocity is gravity's, except at the moment of a jump. Order matters
 * and is the usual one: integrate, push out of walls, then find the floor.
 */
export function stepCharacter(
  body: CharacterBody,
  boxes: Iterable<ColliderBox>,
  shape: CharacterShape,
  profile: PhysicsProfile,
): void {
  const dt = profile.timeStep;
  const { position: p, velocity: v } = body;

  v.y -= profile.gravity * dt;
  const damp = 1 / (1 + dt * profile.damping);
  v.x *= damp;
  v.y *= damp;
  v.z *= damp;

  const feetBefore = p.y;
  p.x += v.x * dt;
  p.y += v.y * dt;
  p.z += v.z * dt;

  // A box is a wall if its top is above anything she could step onto and its
  // bottom is below her head.
  const stepLimit = Math.max(feetBefore, p.y) + shape.stepHeight;
  for (let pass = 0; pass < 3; pass += 1) {
    let moved = false;
    for (const box of boxes) {
      if (top(box) <= stepLimit || bottom(box) >= p.y + shape.height) continue;
      const push = footprintPush(box, p.x, p.z, shape.radius);
      if (!push) continue;
      p.x += push.x;
      p.z += push.z;
      // Walking into a wall stops the part of the walk that goes into it.
      const length = Math.hypot(push.x, push.z);
      if (length > 0) {
        const nx = push.x / length;
        const nz = push.z / length;
        const into = v.x * nx + v.z * nz;
        if (into < 0) {
          v.x -= into * nx;
          v.z -= into * nz;
        }
      }
      moved = true;
    }
    if (!moved) break;
  }

  // The floor is the highest top under her that she could have reached.
  let support = -Infinity;
  for (const box of boxes) {
    const surface = top(box);
    if (surface > stepLimit || surface <= support) continue;
    if (footprintPush(box, p.x, p.z, shape.radius * 0.5)) support = surface;
  }

  if (v.y <= 0 && p.y <= support) {
    p.y = support;
    v.y = 0;
    body.grounded = true;
  } else {
    // A body walking down off a low step stays grounded for that step, so a
    // deck edge is not a fall that cancels a jump.
    body.grounded = v.y <= 0 && p.y - support < 0.06;
  }
}

/** Advance by a frame's worth of whole steps; returns the time left over. */
export function advanceCharacter(
  body: CharacterBody,
  boxes: Iterable<ColliderBox>,
  shape: CharacterShape,
  profile: PhysicsProfile,
  carried: number,
  delta: number,
): number {
  // A frame stalled for a second is not a second of falling through the floor.
  let time = carried + Math.min(delta, 0.1);
  while (time >= profile.timeStep) {
    stepCharacter(body, boxes, shape, profile);
    time -= profile.timeStep;
  }
  return time;
}
