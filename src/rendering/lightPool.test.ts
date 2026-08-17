import { describe, expect, it } from "vitest";
import { Object3D } from "three";
import { lightPool, rankLit } from "./lightPool";

const anchor = () => new Object3D();

describe("which claims get a real light", () => {
  it("lights the nearest claims first", () => {
    const chosen = rankLit(
      [
        { distance: 30, lit: false },
        { distance: 2, lit: false },
        { distance: 11, lit: false },
      ],
      2,
    );
    expect(chosen).toEqual([1, 2]);
  });

  it("never hands out more lights than the pool has", () => {
    const candidates = Array.from({ length: 40 }, (_, index) => ({ distance: index, lit: false }));
    expect(rankLit(candidates, 12)).toHaveLength(12);
    expect(rankLit(candidates, 0)).toHaveLength(0);
  });

  /**
   * The reason for the stickiness: without it a lamp a hair further away than
   * its neighbour swaps in and out as the camera drifts, and both lamps blink.
   */
  it("keeps a burning lamp against something only marginally closer", () => {
    const chosen = rankLit(
      [
        { distance: 10, lit: true },
        { distance: 9.5, lit: false },
      ],
      1,
    );
    expect(chosen).toEqual([0]);
  });

  it("still gives way to something clearly closer", () => {
    const chosen = rankLit(
      [
        { distance: 10, lit: true },
        { distance: 3, lit: false },
      ],
      1,
    );
    expect(chosen).toEqual([1]);
  });
});

describe("the light pool", () => {
  it("hands back a claim it can be asked to release", () => {
    lightPool.reset();
    const claim = lightPool.claim({ anchor: anchor(), color: "#fff", intensity: 2, distance: 5 });
    expect(lightPool.claims().size).toBe(1);
    expect(claim.world.lengthSq()).toBe(0);
    lightPool.release(claim);
    expect(lightPool.claims().size).toBe(0);
  });

  it("keeps every claim, so more may be made than there are lights to fill them", () => {
    lightPool.reset();
    for (let index = 0; index < 40; index += 1) {
      lightPool.claim({ anchor: anchor(), color: "#fff", intensity: 1, distance: 4 });
    }
    expect(lightPool.claims().size).toBe(40);
    lightPool.reset();
    expect(lightPool.claims().size).toBe(0);
  });
});
