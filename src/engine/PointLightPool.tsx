import { useLayoutEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, type Object3D, type PointLight } from "three";
import type { Vec3 } from "./types";
import { lightPool, rankLit, type LightClaim } from "./lightPool";

/** How long a real light takes to fade in on a claim, or out when it loses one. */
const FADE_SECONDS = 0.35;
/** Under this a claim is dark — an unlit trail lamp — and does not want a slot. */
const DARK = 0.02;
/** Re-ranking every frame is wasted work; the camera does not move that fast. */
const RANK_INTERVAL = 0.2;

interface Slot {
  claim: LightClaim | null;
  /** 0 to 1 fade, so a light handed a new claim does not pop on. */
  level: number;
  /** A slot that lost its claim fades out before it can be handed another. */
  retiring: boolean;
  appliedColor: string | null;
}

/**
 * A place asking for a light: an anchor in the scene graph plus what should burn
 * there. Renders nothing but an empty at the anchor point, which is what lets a
 * lamp inside a rising piece light from wherever the piece has got to.
 */
export function usePooledLight({
  color,
  intensity,
  distance,
}: {
  color: string;
  intensity: number;
  distance: number;
}) {
  const anchor = useRef<Object3D>(null);
  const claim = useRef<LightClaim | null>(null);

  useLayoutEffect(() => {
    const point = anchor.current;
    if (!point) return;
    const held = lightPool.claim({ anchor: point, color, intensity, distance });
    claim.current = held;
    return () => {
      lightPool.release(held);
      claim.current = null;
    };
  }, [color, distance, intensity]);

  return { anchor, claim };
}

/** A light that burns at a fixed strength. */
export function PooledLight({
  position = [0, 0, 0],
  color,
  intensity,
  distance,
}: {
  position?: Vec3;
  color: string;
  intensity: number;
  distance: number;
}) {
  const { anchor } = usePooledLight({ color, intensity, distance });
  return <object3D ref={anchor} position={[...position]} />;
}

/**
 * The world's point lights: a constant number of them, alive from the first
 * frame to the last, handed out to whichever claims are nearest the camera.
 *
 * Mounted at the top of the scene by `Stage`, so its lights can be positioned
 * in world space directly. Nothing else in a game may mount a light — see
 * `lightPool` for why the count has to stay still. `budget` is fixed for the
 * life of the scene for the same reason: it is the light count.
 */
export function PointLightPool({ budget }: { budget: number }) {
  const lights = useRef<(PointLight | null)[]>([]);
  const slots = useRef<Slot[]>(
    Array.from({ length: budget }, () => ({
      claim: null,
      level: 0,
      retiring: false,
      appliedColor: null,
    })),
  );
  const sinceRank = useRef(RANK_INTERVAL);

  useFrame(({ camera }, delta) => {
    const claims = [...lightPool.claims()];
    for (const claim of claims) claim.anchor.getWorldPosition(claim.world);

    sinceRank.current += delta;
    if (sinceRank.current >= RANK_INTERVAL) {
      sinceRank.current = 0;
      const burning = new Set(
        slots.current.filter((slot) => slot.claim && !slot.retiring).map((slot) => slot.claim),
      );
      const candidates = claims.filter((claim) => claim.intensity > DARK);
      const winners = new Set(
        rankLit(
          candidates.map((claim) => ({
            distance: camera.position.distanceTo(claim.world),
            lit: burning.has(claim),
          })),
          budget,
        ).map((index) => candidates[index]),
      );

      // A claim that lost its place — or whose owner has gone away, which drops
      // it from the pool and so out of the winners — fades rather than blinks.
      for (const slot of slots.current) {
        if (slot.claim && !winners.has(slot.claim)) slot.retiring = true;
      }

      const held = new Set(
        slots.current.filter((slot) => slot.claim && !slot.retiring).map((slot) => slot.claim),
      );
      for (const winner of winners) {
        if (held.has(winner)) continue;
        const free = slots.current.find((slot) => !slot.claim);
        if (!free) break;
        free.claim = winner;
        free.retiring = false;
        free.level = 0;
        free.appliedColor = null;
        held.add(winner);
      }
    }

    const step = delta / FADE_SECONDS;
    slots.current.forEach((slot, index) => {
      const light = lights.current[index];
      if (!light) return;
      const target = slot.claim && !slot.retiring ? 1 : 0;
      slot.level = MathUtils.clamp(slot.level + Math.sign(target - slot.level) * step, 0, 1);

      if (!slot.claim) {
        light.intensity = 0;
        return;
      }

      light.position.copy(slot.claim.world);
      light.distance = slot.claim.distance;
      light.intensity = slot.claim.intensity * slot.level;
      if (slot.appliedColor !== slot.claim.color) {
        light.color.set(slot.claim.color);
        slot.appliedColor = slot.claim.color;
      }
      // Faded out and unwanted: the slot is free for whoever is nearest next.
      if (slot.retiring && slot.level <= 0) {
        slot.claim = null;
        slot.retiring = false;
      }
    });
  });

  return (
    <>
      {Array.from({ length: budget }, (_, index) => (
        <pointLight
          key={index}
          ref={(light) => {
            lights.current[index] = light;
          }}
          intensity={0}
          distance={5}
          decay={2}
        />
      ))}
    </>
  );
}
