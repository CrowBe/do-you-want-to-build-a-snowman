import { MATERIAL_BY_ID } from "../../snowpeople/materials/materialDefinitions";
import { canUseLoadout, derivePersonality } from "../../snowpeople/building/construction";
import { identityOf } from "../../snowpeople/building/identity";
import { VILLAGE_SEGMENTS } from "../../world/village/segmentDefinitions";
import { BUILD_SITE_POSITION, SNOW_LAYERS_REQUIRED } from "../constants";
import type { VillageSegmentId, SnowPersonState } from "../types";
import { useGameStore, type GameState } from "./gameStore";

const KEY = "snowfolk.v1";

export function snapshot({
  inventory,
  snowDraft,
  worldMaterials,
  snowPeople,
  revealedSegments,
  skated,
}: GameState) {
  const friends = snowPeople.map(({ id, loadout, personality }) => ({
    id,
    loadout,
    place: personality.segmentId,
  }));
  return { inventory, snowDraft, worldMaterials, friends, revealedSegments, skated };
}

/** Save decisions only. Recreate identities and paths from this version of the village.
 * An unfinished walk resumes at the circle. A settled friend stays at home. */
export function restore(raw: string) {
  const { inventory, snowDraft, worldMaterials, friends, revealedSegments, skated } = JSON.parse(
    raw,
  ) as ReturnType<typeof snapshot>;
  const known = (place: VillageSegmentId) => Object.hasOwn(VILLAGE_SEGMENTS, place);
  if (
    !Object.entries(inventory).every(([id, n]) => MATERIAL_BY_ID.has(id) && Number.isSafeInteger(n) && n >= 0) ||
    !Number.isInteger(snowDraft.snowLayers) ||
    snowDraft.snowLayers < 0 ||
    snowDraft.snowLayers > SNOW_LAYERS_REQUIRED ||
    !canUseLoadout(snowDraft.loadout, inventory) ||
    !worldMaterials.every(
      (item) =>
        MATERIAL_BY_ID.has(item.definitionId) &&
        item.position.length === 3 &&
        item.position.every(Number.isFinite) &&
        Number.isFinite(item.rotation),
    ) ||
    !revealedSegments.every((s) => known(s.id) && Number.isFinite(s.revealedAt))
  )
    throw Error("Invalid village");
  const snowPeople = friends.map(({ id, loadout, place }, index): SnowPersonState => {
    if (place !== null && !known(place)) throw Error("Unknown trail");
    const personality = derivePersonality(loadout, index, Object.keys(VILLAGE_SEGMENTS) as VillageSegmentId[]);
    if (place) {
      personality.segmentId = place;
      personality.route = VILLAGE_SEGMENTS[place].route;
      personality.destination = personality.route.at(-1)!;
    }
    const home = !place || revealedSegments.some((s) => s.id === place);
    return {
      id,
      loadout,
      name: identityOf(loadout).name,
      personality,
      position: home ? personality.destination : [BUILD_SITE_POSITION[0], 0.1, BUILD_SITE_POSITION[2]],
      createdAt: -10000,
    };
  });
  return { inventory, snowDraft, worldMaterials, snowPeople, revealedSegments, skated: !!skated };
}

export function enableSaves() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) useGameStore.setState(restore(raw));
  } catch {
    /* Storage may be unavailable or contain an obsolete save. */
  }
  return useGameStore.subscribe((state, prev) => {
    if (
      state.worldMaterials === prev.worldMaterials &&
      state.inventory === prev.inventory &&
      state.snowDraft === prev.snowDraft &&
      state.revealedSegments === prev.revealedSegments &&
      state.skated === prev.skated
    )
      return;
    try {
      localStorage.setItem(KEY, JSON.stringify(snapshot(state)));
    } catch {
      /* Continue playing in memory when browser storage is full or disabled. */
    }
  });
}
