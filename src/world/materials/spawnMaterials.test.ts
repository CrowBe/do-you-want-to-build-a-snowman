import { describe, expect, it } from "vitest";
import {
  BUILD_SITE_POSITION,
  MATERIAL_GATHER_DISTANCE,
  MATERIAL_SPAWN_COUNTS,
  PLAYER_START_POSITION,
} from "../../game/constants";
import type { SpawnZoneId } from "../../game/types";
import { MATERIAL_DEFINITIONS } from "../../snowpeople/materials/materialDefinitions";
import { createSnowDrifts } from "../village/VillageGround";
import { createMaterialSpawns } from "./spawnMaterials";
import { REST_SPOTS, restSpotHeight } from "./restSpots";

const itemsPerZone = () => {
  const counts = new Map<SpawnZoneId, number>();
  for (const material of MATERIAL_DEFINITIONS) {
    const count = MATERIAL_SPAWN_COUNTS[material.id as keyof typeof MATERIAL_SPAWN_COUNTS] ?? 1;
    counts.set(material.spawnZone, (counts.get(material.spawnZone) ?? 0) + count);
  }
  return counts;
};

describe("resting places", () => {
  it("authors more spots than items in every zone, so a run never reuses one", () => {
    for (const [zone, items] of itemsPerZone()) {
      expect(REST_SPOTS[zone].length, `zone ${zone}`).toBeGreaterThan(items);
    }
  });

  it("places every treasure on an authored spot at that spot's surface height", () => {
    const byPosition = new Map(
      Object.values(REST_SPOTS)
        .flat()
        .map((spot) => [`${spot.x},${spot.z}`, restSpotHeight(spot)]),
    );

    for (const spawn of createMaterialSpawns()) {
      const key = `${spawn.position[0]},${spawn.position[2]}`;
      expect(byPosition.has(key), `spawn at ${key}`).toBe(true);
      expect(spawn.position[1]).toBeCloseTo(byPosition.get(key)!);
    }
  });

  it("never leaves two treasures on the same spot", () => {
    const used = createMaterialSpawns().map((spawn) => `${spawn.position[0]},${spawn.position[2]}`);
    expect(new Set(used).size).toBe(used.length);
  });

  it("keeps every spot outside the child's opening gather radius", () => {
    // A treasure that gathers itself on frame one is a treasure nobody found.
    for (const spot of Object.values(REST_SPOTS).flat()) {
      const reach = Math.hypot(spot.x - PLAYER_START_POSITION[0], spot.z - PLAYER_START_POSITION[2]);
      expect(reach, `spot at ${spot.x},${spot.z}`).toBeGreaterThan(MATERIAL_GATHER_DISTANCE);
    }
  });

  it("keeps every spot clear of the build circle", () => {
    const kerbRadius = 2.06;
    for (const spot of Object.values(REST_SPOTS).flat()) {
      const reach = Math.hypot(spot.x - BUILD_SITE_POSITION[0], spot.z - BUILD_SITE_POSITION[2]);
      expect(reach, `spot at ${spot.x},${spot.z}`).toBeGreaterThan(kerbRadius);
    }
  });

  it("never leaves a treasure inside a snow drift", () => {
    const drifts = createSnowDrifts();
    // Height of a drift's ellipsoid above a world point, or -Infinity outside it.
    const driftHeightAt = (drift: (typeof drifts)[number], x: number, z: number) => {
      const dx = x - drift.position[0];
      const dz = z - drift.position[2];
      const cos = Math.cos(-drift.rotation);
      const sin = Math.sin(-drift.rotation);
      const localX = (dx * cos - dz * sin) / drift.scale[0];
      const localZ = (dx * sin + dz * cos) / drift.scale[2];
      const radial = localX * localX + localZ * localZ;
      if (radial >= 1) return Number.NEGATIVE_INFINITY;
      return drift.position[1] + drift.scale[1] * Math.sqrt(1 - radial);
    };

    // The expansions sit on their own raised platforms, clear of the village drifts.
    const villageZones = ["garden", "trees", "houses"] as const;
    for (const zone of villageZones) {
      for (const spot of REST_SPOTS[zone]) {
        const buriedUnder = drifts.reduce(
          (highest, drift) => Math.max(highest, driftHeightAt(drift, spot.x, spot.z)),
          Number.NEGATIVE_INFINITY,
        );
        expect(buriedUnder, `spot at ${spot.x},${spot.z}`).toBeLessThan(restSpotHeight(spot));
      }
    }
  });

  it("draws each treasure from the zone its material is declared with", () => {
    const zoneOfSpot = new Map<string, SpawnZoneId>();
    for (const [zone, spots] of Object.entries(REST_SPOTS)) {
      for (const spot of spots) zoneOfSpot.set(`${spot.x},${spot.z}`, zone as SpawnZoneId);
    }

    for (const spawn of createMaterialSpawns()) {
      const definition = MATERIAL_DEFINITIONS.find((material) => material.id === spawn.definitionId)!;
      expect(zoneOfSpot.get(`${spawn.position[0]},${spawn.position[2]}`)).toBe(definition.spawnZone);
    }
  });
});
