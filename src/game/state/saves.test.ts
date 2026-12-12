import { beforeEach, describe, expect, it } from "vitest";
import { BUILD_SITE_POSITION } from "../constants";
import { useGameStore } from "./gameStore";
import { restore, snapshot } from "./saves";

const state = useGameStore.getState;
const roundTrip = () => restore(JSON.stringify(snapshot(state())));

describe("the first adventure", () => {
  beforeEach(() => state().resetGame());

  it("has a carrot nearby and saves a partly dressed friend", () => {
    const carrot = state().worldMaterials.find((item) => item.definitionId === "carrot")!;
    expect(carrot.position[0]).toBe(-2.6);
    state().collectMaterial(carrot.instanceId);
    for (let i = 0; i < 3; i++) state().addSnowLayer();
    state().setDraftMaterial("nose", "carrot");
    state().setDraftMaterial("leftArm", "branch");
    const saved = roundTrip();
    expect(saved.snowDraft.loadout).toEqual({ nose: "carrot", leftArm: "branch" });
    expect(saved.worldMaterials.some((item) => item.instanceId === carrot.instanceId)).toBe(false);
    const friend = state().completeSnowPerson();
    expect(friend.personality.segmentId).toBe("woodland-glade");
    expect(state().inventory).toMatchObject({ branch: 1, carrot: 0, woolHat: 1 });
    const walking = roundTrip().snowPeople[0];
    expect(walking.position[0]).toBe(BUILD_SITE_POSITION[0]);
    expect(walking.personality.route).toEqual(friend.personality.route);
    state().revealVillageSegment("woodland-glade", friend.id);
    const settled = roundTrip();
    expect(settled.snowPeople[0].position).toEqual(friend.personality.destination);
    expect(settled.snowPeople[0].name).toBe(friend.name);
    expect(settled.revealedSegments).toHaveLength(1);
  });

  it("allows a bare friend after the last pat", () => {
    expect(() => state().completeSnowPerson()).toThrow();
    for (let i = 0; i < 3; i++) state().addSnowLayer();
    expect(state().completeSnowPerson().loadout).toEqual({});
    expect(roundTrip().snowPeople[0].personality.segmentId).toBe("woodland-glade");
  });

  it("rejects damaged saves and obsolete treasure ids", () => {
    expect(() => restore("broken")).toThrow();
    expect(() => restore(JSON.stringify({ ...snapshot(state()), inventory: { gone: 1 } }))).toThrow();
  });
});
