import { beforeEach, describe, expect, it } from "vitest";
import { MATERIAL_SPAWN_COUNTS, SNOW_LAYERS_REQUIRED } from "../constants";
import type { SnowPersonLoadout } from "../types";
import { useGameStore } from "../state/gameStore";
import { createMaterialSpawns } from "../../world/materials/spawnMaterials";
import { derivePersonality } from "../../snowpeople/building/construction";

const woodlandLoadout: SnowPersonLoadout = {
  nose: "pineCone",
  leftArm: "branch",
  rightArm: "branch",
  headwear: "bucket",
  accessory: "scarf",
};

const woodlandInventory = {
  pineCone: 1,
  branch: 2,
  bucket: 1,
  scarf: 1,
};

const marketLoadout: SnowPersonLoadout = {
  nose: "carrot",
  leftArm: "broom",
  rightArm: "broom",
  headwear: "woolHat",
  accessory: "buttons",
};

const marketInventory = {
  carrot: 1,
  broom: 2,
  woolHat: 1,
  buttons: 1,
};

describe("material spawning", () => {
  it("creates the configured count of every material", () => {
    const spawns = createMaterialSpawns();
    for (const [materialId, expectedCount] of Object.entries(MATERIAL_SPAWN_COUNTS)) {
      expect(spawns.filter((spawn) => spawn.definitionId === materialId)).toHaveLength(expectedCount);
    }
  });
});

describe("incremental snow-person construction", () => {
  beforeEach(() => {
    useGameStore.getState().resetGame();
  });

  it("adds snow one layer at a time and caps the body at three layers", () => {
    for (let index = 0; index < 5; index += 1) useGameStore.getState().addSnowLayer();
    expect(useGameStore.getState().snowDraft.snowLayers).toBe(SNOW_LAYERS_REQUIRED);
  });

  it("keeps selected parts in the draft while the builder is closed", () => {
    useGameStore.setState({
      inventory: { carrot: 1 },
      snowDraft: { snowLayers: SNOW_LAYERS_REQUIRED, loadout: {} },
    });
    useGameStore.getState().setDraftMaterial("nose", "carrot");
    useGameStore.getState().closeBuilder();
    useGameStore.getState().openBuilder();

    expect(useGameStore.getState().snowDraft.loadout.nose).toBe("carrot");
  });

  it("does not attach collected parts before the snow body is ready", () => {
    useGameStore.setState({ inventory: { carrot: 1 } });
    useGameStore.getState().setDraftMaterial("nose", "carrot");
    expect(useGameStore.getState().snowDraft.loadout.nose).toBeUndefined();
  });

  it("selects a reveal from the finished friend's traits and consumes only its parts", () => {
    useGameStore.setState({
      inventory: woodlandInventory,
      snowDraft: { snowLayers: SNOW_LAYERS_REQUIRED, loadout: woodlandLoadout },
    });
    const snowPerson = useGameStore.getState().completeSnowPerson();
    const state = useGameStore.getState();

    expect(snowPerson.personality.segmentId).toBe("woodland-glade");
    expect(state.inventory).toMatchObject({ pineCone: 0, branch: 0, bucket: 0, scarf: 0 });
    expect(state.snowDraft).toEqual({ snowLayers: 0, loadout: {} });
    expect(state.mode).toBe("reveal");
  });

  it("reveals a village segment once when its snow friend arrives", () => {
    expect(useGameStore.getState().revealVillageSegment("woodland-glade", "snowperson-1")).toBe(true);
    expect(useGameStore.getState().revealVillageSegment("woodland-glade", "snowperson-2")).toBe(false);
    expect(useGameStore.getState().revealedSegments).toHaveLength(1);
    expect(useGameStore.getState().revealedSegments[0]).toMatchObject({
      id: "woodland-glade",
      revealedBySnowPersonId: "snowperson-1",
    });
  });

  it("chooses an unrevealed alternative when the preferred segment already exists", () => {
    useGameStore.setState({
      inventory: marketInventory,
      snowDraft: { snowLayers: SNOW_LAYERS_REQUIRED, loadout: marketLoadout },
      revealedSegments: [{
        id: "woodland-glade",
        revealedAt: Date.now(),
        revealedBySnowPersonId: "snowperson-previous",
      }],
    });

    expect(useGameStore.getState().completeSnowPerson().personality.segmentId).toBe("frostfair-market");
  });

  it("rejects a finished draft that the inventory cannot supply", () => {
    useGameStore.setState({
      inventory: { ...woodlandInventory, branch: 1 },
      snowDraft: { snowLayers: SNOW_LAYERS_REQUIRED, loadout: woodlandLoadout },
    });
    expect(() => useGameStore.getState().completeSnowPerson()).toThrow("Cannot build a snow person");
  });

  it("rejects materials placed in incompatible construction slots", () => {
    useGameStore.setState({
      inventory: { ...woodlandInventory, scarf: 2 },
      snowDraft: {
        snowLayers: SNOW_LAYERS_REQUIRED,
        loadout: { ...woodlandLoadout, nose: "scarf" },
      },
    });
    expect(() => useGameStore.getState().completeSnowPerson()).toThrow("Cannot build a snow person");
  });

  it("derives a woodland destination from strong, forest-themed parts", () => {
    const personality = derivePersonality(woodlandLoadout, 0, []);
    expect(personality.segmentId).toBe("woodland-glade");
    expect(personality.capabilities).toContain("trail-maker");
  });
});
