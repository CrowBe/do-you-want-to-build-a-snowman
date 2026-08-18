import { describe, expect, it } from "vitest";
import type { SnowPersonLoadout } from "../../game/types";
import { MATERIAL_DEFINITIONS } from "../materials/materialDefinitions";
import { identityOf, loadoutKey, signatureOf } from "./identity";

const idsForSlot = (slot: string) =>
  MATERIAL_DEFINITIONS.filter((material) => material.slot === slot).map((material) => material.id);

/**
 * Every friend the game can ever produce: each nose, each *unordered* pair of
 * arms, each hat, each finishing touch. Left and right arm swapped is the same
 * character holding things the other way round, so the pairs are drawn without
 * repetition of order.
 */
const everyCombination = (): SnowPersonLoadout[] => {
  const noses = idsForSlot("nose");
  const arms = idsForSlot("arm");
  const hats = idsForSlot("headwear");
  const touches = idsForSlot("accessory");
  const loadouts: SnowPersonLoadout[] = [];

  for (const nose of noses) {
    for (let left = 0; left < arms.length; left += 1) {
      for (let right = left; right < arms.length; right += 1) {
        for (const headwear of hats) {
          for (const accessory of touches) {
            loadouts.push({ nose, leftArm: arms[left], rightArm: arms[right], headwear, accessory });
          }
        }
      }
    }
  }
  return loadouts;
};

describe("a snow friend's identity", () => {
  const combinations = everyCombination();

  it("has a village worth of friends in it", () => {
    // Not an assertion about the exact number — only that the space is deep
    // enough that a child could keep building without repeating themselves.
    expect(combinations.length).toBeGreaterThan(500);
  });

  it("gives every combination of parts its own name and title", () => {
    const seen = new Map<string, SnowPersonLoadout>();
    for (const loadout of combinations) {
      const { name, title } = identityOf(loadout);
      const identity = `${name}, ${title}`;
      const clash = seen.get(identity);
      expect(clash, `${identity} is also ${JSON.stringify(clash)} and ${JSON.stringify(loadout)}`)
        .toBeUndefined();
      seen.set(identity, loadout);
    }
    expect(seen.size).toBe(combinations.length);
  });

  it("never spells a name oddly: no empty or doubled-up pieces", () => {
    for (const loadout of combinations) {
      const [given, family] = identityOf(loadout).name.split(" ");
      expect(given.length, given).toBeGreaterThan(3);
      expect(family.length, family).toBeGreaterThan(4);
      expect(family, family).not.toMatch(/(.{3,})\1/);
    }
  });

  it("treats a friend's arms as a pair rather than a left and a right", () => {
    const base = { nose: "carrot", headwear: "woolHat", accessory: "buttons" } as const;
    const one = identityOf({ ...base, leftArm: "branch", rightArm: "broom" });
    const other = identityOf({ ...base, leftArm: "broom", rightArm: "branch" });
    expect(one).toEqual(other);
    expect(loadoutKey({ ...base, leftArm: "branch", rightArm: "broom" }))
      .toBe(loadoutKey({ ...base, leftArm: "broom", rightArm: "branch" }));
  });

  it("keeps a friend the same friend every time they are built", () => {
    const loadout: SnowPersonLoadout = {
      nose: "pineCone",
      leftArm: "branch",
      rightArm: "branch",
      headwear: "bucket",
      accessory: "scarf",
    };
    expect(identityOf(loadout)).toEqual(identityOf({ ...loadout }));
  });

  it("changes how a friend is rolled when any one part changes", () => {
    // Not every part can move every dial — but across the whole space, all of
    // them are used, which is what stops the village looking like one snowman
    // in different hats.
    const looks = new Set(
      combinations.map((loadout) => {
        const signature = signatureOf(loadout);
        return [
          signature.snow[0],
          signature.girth,
          signature.stature,
          signature.head,
          signature.smileWidth,
          signature.eyeSpacing,
          signature.cheeks,
        ].join("/");
      }),
    );
    expect(looks.size).toBeGreaterThan(100);
  });

  it("still names a half-built friend, so the workshop has somebody in it", () => {
    const partial = identityOf({ nose: "carrot", headwear: "woolHat" });
    expect(partial.name.split(" ")).toHaveLength(2);
    expect(partial.title.length).toBeGreaterThan(0);
  });

  it("gives every material a piece of identity to contribute", () => {
    for (const material of MATERIAL_DEFINITIONS) {
      expect(material.identity, material.id).toBeTruthy();
      if (material.slot === "arm") expect(material.identityPair, material.id).toBeTruthy();
    }
  });
});
