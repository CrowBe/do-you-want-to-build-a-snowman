import { create } from "zustand";
import { BUILD_SITE_POSITION, SNOW_LAYERS_REQUIRED } from "../constants";
import type {
  ConstructionSlot,
  GameMode,
  InteractionTarget,
  Inventory,
  SnowPersonDraft,
  SnowPersonLoadout,
  SnowPersonState,
  VillageSegmentId,
  VillageSegmentState,
  WorldMaterial,
} from "../types";
import { chooseDebutSpawn, createMaterialSpawns } from "../../world/materials/spawnMaterials";
import {
  canUseLoadout,
  derivePersonality,
} from "../../snowpeople/building/construction";
import { identityOf } from "../../snowpeople/building/identity";
import {
  compatibleSlot,
  getMaterial,
} from "../../snowpeople/materials/materialDefinitions";
import { VILLAGE_SEGMENTS } from "../../world/village/segmentDefinitions";
import { frameRuntimes } from "../../engine";
import { playerRuntime } from "../../player/playerRuntime";

interface GameState {
  mode: GameMode;
  worldMaterials: WorldMaterial[];
  inventory: Inventory;
  snowDraft: SnowPersonDraft;
  snowPeople: SnowPersonState[];
  revealedSegments: VillageSegmentState[];
  interactionTarget: InteractionTarget;
  latestSnowPersonId: string | null;
  toast: string | null;
  setInteractionTarget: (target: InteractionTarget) => void;
  collectMaterial: (instanceId: string) => string | null;
  addWorldMaterial: (material: WorldMaterial) => void;
  openBuilder: () => void;
  closeBuilder: () => void;
  addSnowLayer: () => void;
  setDraftMaterial: (slot: ConstructionSlot, materialId: string) => void;
  removeDraftMaterial: (slot: ConstructionSlot) => void;
  completeSnowPerson: () => SnowPersonState;
  revealVillageSegment: (segmentId: VillageSegmentId, snowPersonId: string) => boolean;
  finishReveal: () => void;
  clearToast: () => void;
  resetGame: () => void;
}

const initialState = () => ({
  mode: "exploring" as const,
  worldMaterials: createMaterialSpawns(),
  inventory: {} as Inventory,
  snowDraft: { snowLayers: 0, loadout: {} } as SnowPersonDraft,
  snowPeople: [] as SnowPersonState[],
  revealedSegments: [] as VillageSegmentState[],
  interactionTarget: null as InteractionTarget,
  latestSnowPersonId: null as string | null,
  toast: "Visit the snow circle and start shaping a new friend!" as string | null,
});

export const useGameStore = create<GameState>((set, get) => ({
  ...initialState(),
  setInteractionTarget: (target) => {
    const current = get().interactionTarget;
    const unchanged = current?.kind === target?.kind && current?.label === target?.label;
    if (!unchanged) set({ interactionTarget: target });
  },
  collectMaterial: (instanceId) => {
    const material = get().worldMaterials.find((item) => item.instanceId === instanceId);
    if (!material) return null;
    set((state) => ({
      worldMaterials: state.worldMaterials.filter((item) => item.instanceId !== instanceId),
      inventory: {
        ...state.inventory,
        [material.definitionId]: (state.inventory[material.definitionId] ?? 0) + 1,
      },
      interactionTarget: null,
    }));
    return material.definitionId;
  },
  /**
   * A treasure the village has just produced. Where it goes is decided outside
   * the store, in `chooseSpawn`, so the rule stays testable without one.
   */
  addWorldMaterial: (material) => set((state) => ({
    worldMaterials: [...state.worldMaterials, material],
  })),
  openBuilder: () => set({ mode: "building", interactionTarget: null }),
  closeBuilder: () => set({ mode: "exploring" }),
  addSnowLayer: () => set((state) => ({
    snowDraft: {
      ...state.snowDraft,
      snowLayers: Math.min(SNOW_LAYERS_REQUIRED, state.snowDraft.snowLayers + 1),
    },
  })),
  setDraftMaterial: (slot, materialId) => {
    const state = get();
    if (state.snowDraft.snowLayers < SNOW_LAYERS_REQUIRED) return;
    const material = getMaterial(materialId);
    if (!compatibleSlot(material, slot)) return;
    const usedElsewhere = Object.entries(state.snowDraft.loadout).filter(
      ([draftSlot, id]) => draftSlot !== slot && id === materialId,
    ).length;
    if (usedElsewhere >= (state.inventory[materialId] ?? 0)) return;
    set({ snowDraft: { ...state.snowDraft, loadout: { ...state.snowDraft.loadout, [slot]: materialId } } });
  },
  removeDraftMaterial: (slot) => set((state) => {
    const loadout = { ...state.snowDraft.loadout };
    delete loadout[slot];
    return { snowDraft: { ...state.snowDraft, loadout } };
  }),
  completeSnowPerson: () => {
    const state = get();
    const loadout = state.snowDraft.loadout;
    if (state.snowDraft.snowLayers < SNOW_LAYERS_REQUIRED) {
      throw new Error("The snow body is not finished yet.");
    }
    if (!canUseLoadout(loadout, state.inventory)) {
      throw new Error("Cannot build a snow person with the selected inventory.");
    }
    const completeLoadout = loadout as SnowPersonLoadout;
    const index = state.snowPeople.length;
    const revealed = state.revealedSegments.map((segment) => segment.id);
    // Places somebody is already walking towards are spoken for. Without this a
    // second friend built while the first is still on the road picks the same
    // destination and arrives at a door that is already open.
    const claimed = state.snowPeople
      .map((existing) => existing.personality.segmentId)
      .filter((id): id is VillageSegmentId => id !== null && !revealed.includes(id));

    const snowPerson: SnowPersonState = {
      id: `snowperson-${Date.now()}-${index}`,
      // Their name is the combination of parts they were built from: build the
      // same friend twice and the same friend turns up.
      name: identityOf(completeLoadout).name,
      loadout: completeLoadout,
      personality: derivePersonality(completeLoadout, index, revealed, claimed),
      position: [BUILD_SITE_POSITION[0], 0.1, BUILD_SITE_POSITION[2]],
      createdAt: performance.now(),
    };
    const inventory = { ...state.inventory };
    Object.values(completeLoadout).forEach((materialId) => {
      inventory[materialId] = Math.max(0, (inventory[materialId] ?? 0) - 1);
    });
    const snowPeople = [...state.snowPeople, snowPerson];
    const heading = snowPerson.personality.segmentId;
    set({
      inventory,
      snowDraft: { snowLayers: 0, loadout: {} },
      snowPeople,
      latestSnowPersonId: snowPerson.id,
      mode: "reveal",
      interactionTarget: null,
      toast: heading
        ? `${snowPerson.name} is opening a path to ${VILLAGE_SEGMENTS[heading].shortName}. Follow them!`
        : `${snowPerson.name} is joining the others around the village square.`,
    });
    return snowPerson;
  },
  revealVillageSegment: (segmentId, snowPersonId) => {
    const state = get();
    if (state.revealedSegments.some((segment) => segment.id === segmentId)) return false;
    const definition = VILLAGE_SEGMENTS[segmentId];
    // A place hanging off another cannot rise before the one it hangs off.
    if (definition.requires && !state.revealedSegments.some((segment) => segment.id === definition.requires)) {
      return false;
    }
    // A place arrives with one of the treasures only it has. Where that goes is
    // decided outside the store, in `chooseDebutSpawn`, for the same reason the
    // drip spawner's choice is: the rule stays testable without a scene. It
    // ignores the world cap on purpose — see `hasWorldRoom`, which is what
    // holds the ordinary spawner back until the overflow has been carried away.
    const debut = chooseDebutSpawn(
      segmentId,
      {
        worldMaterials: state.worldMaterials,
        playerPosition: [playerRuntime.position.x, playerRuntime.position.z],
      },
      Math.random,
    );
    set({
      worldMaterials: debut ? [...state.worldMaterials, debut] : state.worldMaterials,
      revealedSegments: [
        ...state.revealedSegments,
        { id: segmentId, revealedAt: Date.now(), revealedBySnowPersonId: snowPersonId },
      ],
      toast: `${definition.name} is rising out of the snow!`,
    });
    return true;
  },
  finishReveal: () => set({ mode: "exploring", latestSnowPersonId: null }),
  clearToast: () => set({ toast: null }),
  /**
   * A new run: the saved state back to its opening shape, and every frame
   * runtime with it. The runtimes used to be listed here by hand and the list
   * named two of the five, so treasures in flight, trail progress and the
   * pieces of a place still rising were all inherited by the next run. The
   * registry is what makes that impossible — see `engine/frameRuntimes`.
   */
  resetGame: () => {
    frameRuntimes.resetAll();
    set(initialState());
  },
}));
