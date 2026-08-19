import { beforeEach, describe, expect, it } from "vitest";
import { SNOW_LAYERS_REQUIRED, WORLD_HALF_SIZE } from "../constants";
import type { SnowPersonLoadout } from "../types";
import { useGameStore } from "../state/gameStore";
import { createMaterialSpawns } from "../../world/materials/spawnMaterials";
import {
  MATERIAL_BY_ID,
  MATERIAL_DEFINITIONS,
  MATERIAL_STARTING_KIT,
} from "../../snowpeople/materials/materialDefinitions";
import { derivePersonality } from "../../snowpeople/building/construction";
import { SEGMENT_IDS, VILLAGE_SEGMENTS } from "../../world/village/segmentDefinitions";
import { hasWorldRoom, worldMaterialCap } from "../../world/materials/spawnMaterials";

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

describe("the opening kit", () => {
  it("lays out exactly what the starting kit asks for, and nothing else", () => {
    const spawns = createMaterialSpawns();
    for (const [materialId, expectedCount] of Object.entries(MATERIAL_STARTING_KIT)) {
      expect(spawns.filter((spawn) => spawn.definitionId === materialId)).toHaveLength(expectedCount);
    }
    const kitTotal = Object.values(MATERIAL_STARTING_KIT).reduce((total, count) => total + count, 0);
    expect(spawns).toHaveLength(kitTotal);
  });

  it("holds back every treasure that belongs to a place nobody has opened", () => {
    const opening = new Set(createMaterialSpawns().map((spawn) => spawn.definitionId));
    for (const material of MATERIAL_DEFINITIONS) {
      if (material.requiresSegment) expect(opening.has(material.id), material.id).toBe(false);
    }
  });

  it("starts nobody with more than one decorative treasure", () => {
    const decorative = createMaterialSpawns().filter(
      (spawn) => MATERIAL_BY_ID.get(spawn.definitionId)!.slot === "accessory",
    );
    expect(decorative).toHaveLength(1);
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

  it("sends two friends built back to back to two different places", () => {
    useGameStore.setState({
      inventory: { ...woodlandInventory, ...marketInventory, branch: 2, broom: 2 },
      snowDraft: { snowLayers: SNOW_LAYERS_REQUIRED, loadout: woodlandLoadout },
    });
    const first = useGameStore.getState().completeSnowPerson();

    useGameStore.setState({
      snowDraft: { snowLayers: SNOW_LAYERS_REQUIRED, loadout: marketLoadout },
    });
    const second = useGameStore.getState().completeSnowPerson();

    // The first friend has not arrived yet, so nothing is revealed — the second
    // still has to pick somewhere else to go.
    expect(useGameStore.getState().revealedSegments).toHaveLength(0);
    expect(second.personality.segmentId).not.toBe(first.personality.segmentId);
  });

  it("keeps a friend in the village when every reachable place is already open", () => {
    useGameStore.setState({
      inventory: woodlandInventory,
      snowDraft: { snowLayers: SNOW_LAYERS_REQUIRED, loadout: woodlandLoadout },
      revealedSegments: SEGMENT_IDS.map((id) => ({
        id,
        revealedAt: Date.now(),
        revealedBySnowPersonId: "snowperson-previous",
      })),
    });

    const snowPerson = useGameStore.getState().completeSnowPerson();
    expect(snowPerson.personality.segmentId).toBeNull();
    // They still walk somewhere — just to a spot inside the village.
    const [x, , z] = snowPerson.personality.destination;
    expect(Math.max(Math.abs(x), Math.abs(z))).toBeLessThan(WORLD_HALF_SIZE);
    expect(useGameStore.getState().toast).toContain("village square");
  });

  it("hands a place's own treasure out with the place, even over the world cap", () => {
    // A journey that ends in a village which had not got round to producing the
    // one thing that place has is the failure this exists to stop.
    const cap = worldMaterialCap(0);
    useGameStore.setState({
      worldMaterials: Array.from({ length: cap + 4 }, (_, index) => ({
        instanceId: `filler-${index}`,
        definitionId: "carrot",
        position: [40 + index, 0, 40] as [number, number, number],
        rotation: 0,
        surface: "snow" as const,
      })),
    });

    expect(useGameStore.getState().revealVillageSegment("woodland-glade", "snowperson-1")).toBe(true);
    const glade = useGameStore.getState().worldMaterials.filter((item) => item.definitionId === "winterFlowers");
    expect(glade).toHaveLength(1);
    // And the ordinary spawner stays shut until the overflow has been walked off.
    const state = useGameStore.getState();
    expect(hasWorldRoom(state.worldMaterials.length, state.revealedSegments.length)).toBe(false);
  });

  it("gives every place something of its own to arrive with", () => {
    // Opened in dependency order, so nothing is refused for standing behind a
    // place that has not risen.
    for (const segmentId of SEGMENT_IDS) {
      const definition = VILLAGE_SEGMENTS[segmentId];
      if (definition.requires) {
        expect(useGameStore.getState().revealedSegments.map((segment) => segment.id))
          .toContain(definition.requires);
      }
      expect(useGameStore.getState().revealVillageSegment(segmentId, `snowperson-${segmentId}`)).toBe(true);
      const own = useGameStore.getState().worldMaterials.filter(
        (item) => MATERIAL_BY_ID.get(item.definitionId)!.requiresSegment === segmentId,
      );
      expect(own.length, segmentId).toBeGreaterThanOrEqual(1);
    }
  });

  it("will not raise a place before the one it is reached through", () => {
    expect(useGameStore.getState().revealVillageSegment("starfall-overlook", "snowperson-1")).toBe(false);
    useGameStore.getState().revealVillageSegment("woodland-glade", "snowperson-1");
    expect(useGameStore.getState().revealVillageSegment("starfall-overlook", "snowperson-2")).toBe(true);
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
