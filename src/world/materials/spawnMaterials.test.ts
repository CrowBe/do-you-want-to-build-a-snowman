import { describe, expect, it } from "vitest";
import {
  BUILD_SITE_POSITION,
  MATERIAL_GATHER_DISTANCE,
  MATERIAL_SPAWN_CLEARANCE,
  MATERIAL_STARTING_KIT,
  PLAYER_START_POSITION,
} from "../../game/constants";
import type { SpawnZoneId } from "../../game/types";
import { MATERIAL_BY_ID, MATERIAL_DEFINITIONS } from "../../snowpeople/materials/materialDefinitions";
import { SEGMENT_IDS } from "../village/segmentDefinitions";
import { createSnowDrifts } from "../village/VillageGround";
import {
  chooseDebutSpawn,
  chooseSpawn,
  createMaterialSpawns,
  createRandom,
  hasWorldRoom,
  unmetSlots,
  worldMaterialCap,
} from "./spawnMaterials";
import { REST_SPOTS, restSpotHeight } from "./restSpots";

const itemsPerZone = () => {
  const counts = new Map<SpawnZoneId, number>();
  for (const material of MATERIAL_DEFINITIONS) {
    const count = MATERIAL_STARTING_KIT[material.id as keyof typeof MATERIAL_STARTING_KIT] ?? 0;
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

  it("gives every zone enough spots for the village to keep producing into it", () => {
    // Zones the opening kit never touches still need room, because the drip
    // spawner fills them for the rest of the run.
    for (const [zone, spots] of Object.entries(REST_SPOTS)) {
      expect(spots.length, `zone ${zone}`).toBeGreaterThanOrEqual(4);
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

describe("what the village produces next", () => {
  const openWorld = {
    worldMaterials: [],
    inventory: {},
    revealedSegments: [],
    playerPosition: [PLAYER_START_POSITION[0], PLAYER_START_POSITION[2]] as const,
  };

  it("only ever offers treasures from places that have actually opened", () => {
    const random = createRandom(7);
    for (let attempt = 0; attempt < 400; attempt += 1) {
      const spawned = chooseSpawn(openWorld, random)!;
      const definition = MATERIAL_DEFINITIONS.find((item) => item.id === spawned.definitionId)!;
      expect(definition.requiresSegment, definition.id).toBeUndefined();
    }
  });

  it("puts a far place's own treasure into circulation once it is open", () => {
    const random = createRandom(11);
    const seen = new Set<string>();
    for (let attempt = 0; attempt < 600; attempt += 1) {
      seen.add(chooseSpawn({ ...openWorld, revealedSegments: ["woodland-glade"] }, random)!.definitionId);
    }
    expect(seen.has("winterFlowers")).toBe(true);
  });

  it("never puts a treasure on a spot that already has one", () => {
    const random = createRandom(3);
    const worldMaterials = [...createMaterialSpawns()];
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const spawned = chooseSpawn({ ...openWorld, worldMaterials }, random);
      if (!spawned) break;
      const taken = worldMaterials.map((item) => `${item.position[0]},${item.position[2]}`);
      expect(taken).not.toContain(`${spawned.position[0]},${spawned.position[2]}`);
      worldMaterials.push(spawned);
    }
  });

  it("never puts one down close enough for the child to watch it appear", () => {
    const random = createRandom(5);
    const playerPosition = [6.7, -1.9] as const;
    for (let attempt = 0; attempt < 200; attempt += 1) {
      const spawned = chooseSpawn({ ...openWorld, playerPosition }, random)!;
      const reach = Math.hypot(spawned.position[0] - playerPosition[0], spawned.position[2] - playerPosition[1]);
      expect(reach).toBeGreaterThan(MATERIAL_SPAWN_CLEARANCE);
    }
  });

  it("gives up rather than doubling up when every spot in reach is taken", () => {
    const worldMaterials = Object.values(REST_SPOTS)
      .flat()
      .map((spot, index) => ({
        instanceId: `taken-${index}`,
        definitionId: "carrot",
        position: [spot.x, restSpotHeight(spot), spot.z] as const,
        rotation: 0,
        surface: spot.surface,
      }));
    expect(chooseSpawn({ ...openWorld, worldMaterials }, createRandom(9))).toBeNull();
  });

  it("leans towards the parts a friend cannot be finished without", () => {
    // Two arms short, everything else in hand: arms should dominate what turns up.
    const stuck = { carrot: 1, woolHat: 1, buttons: 1 };
    const random = createRandom(13);
    let arms = 0;
    for (let attempt = 0; attempt < 400; attempt += 1) {
      const spawned = chooseSpawn({ ...openWorld, inventory: stuck }, random)!;
      if (MATERIAL_DEFINITIONS.find((item) => item.id === spawned.definitionId)!.slot === "arm") arms += 1;
    }
    expect(arms / 400).toBeGreaterThan(0.5);
  });

  it("counts an empty inventory as short of every slot, and a full one as short of none", () => {
    expect(unmetSlots({})).toEqual(new Set(["nose", "arm", "headwear", "accessory"]));
    // One arm is not two: a friend needs a pair.
    expect(unmetSlots({ carrot: 1, branch: 1, woolHat: 1, buttons: 1 })).toEqual(new Set(["arm"]));
    expect(unmetSlots({ carrot: 1, branch: 2, woolHat: 1, buttons: 1 }).size).toBe(0);
  });

  it("raises the ceiling as the village grows", () => {
    expect(worldMaterialCap(0)).toBeLessThan(worldMaterialCap(5));
  });

  it("stays shut while the world is over its cap, not merely level with it", () => {
    const cap = worldMaterialCap(1);
    expect(hasWorldRoom(cap - 1, 1)).toBe(true);
    expect(hasWorldRoom(cap, 1)).toBe(false);
    // A debut treasure can push the count past the ceiling; the spawner has to
    // wait out the whole overflow rather than resuming the moment it is not
    // exactly at the cap.
    expect(hasWorldRoom(cap + 3, 1)).toBe(false);
  });
});

describe("the treasure a place arrives with", () => {
  const nowhere = { worldMaterials: [], playerPosition: [0, 0] as const };

  it("puts out something only that place has, in that place", () => {
    const random = createRandom(21);
    for (const segmentId of SEGMENT_IDS) {
      const debut = chooseDebutSpawn(segmentId, nowhere, random);
      const definition = MATERIAL_BY_ID.get(debut!.definitionId)!;
      expect(definition.requiresSegment, segmentId).toBe(segmentId);
      const spots = REST_SPOTS[definition.spawnZone].map((spot) => `${spot.x},${spot.z}`);
      expect(spots).toContain(`${debut!.position[0]},${debut!.position[2]}`);
    }
  });

  it("lies there already settled, the way the opening kit does", () => {
    // The place is still rising: a treasure pushing itself up out of ground that
    // is itself arriving reads as a spawner, not as something left behind.
    expect(chooseDebutSpawn("woodland-glade", nowhere, createRandom(2))!.arrivedAt).toBeUndefined();
  });

  it("arrives however full the world is, because a guarantee a cap can veto is not one", () => {
    const stuffed = Object.values(REST_SPOTS)
      .flat()
      .filter((spot) => !REST_SPOTS.woodlandGlade.includes(spot))
      .map((spot, index) => ({
        instanceId: `taken-${index}`,
        definitionId: "carrot",
        position: [spot.x, restSpotHeight(spot), spot.z] as [number, number, number],
        rotation: 0,
        surface: spot.surface,
      }));
    expect(hasWorldRoom(stuffed.length, 1)).toBe(false);
    const debut = chooseDebutSpawn("woodland-glade", { ...nowhere, worldMaterials: stuffed }, createRandom(4));
    expect(debut?.definitionId).toBe("winterFlowers");
  });

  it("never doubles up on a spot that already has something on it", () => {
    const random = createRandom(31);
    const worldMaterials = [...createMaterialSpawns()];
    for (const segmentId of SEGMENT_IDS) {
      const debut = chooseDebutSpawn(segmentId, { ...nowhere, worldMaterials }, random)!;
      const taken = worldMaterials.map((item) => `${item.position[0]},${item.position[2]}`);
      expect(taken).not.toContain(`${debut.position[0]},${debut.position[2]}`);
      worldMaterials.push(debut);
    }
  });

  it("keeps out of the child's lap where it can, and still puts one out where it cannot", () => {
    // Standing in the middle of the glade: every spot in it is inside the
    // clearance, so the rule bends to the furthest one rather than skipping.
    const middle = REST_SPOTS.woodlandGlade[0];
    const debut = chooseDebutSpawn(
      "woodland-glade",
      { worldMaterials: [], playerPosition: [middle.x, middle.z] },
      createRandom(8),
    )!;
    expect(debut.definitionId).toBe("winterFlowers");
    const others = REST_SPOTS.woodlandGlade.map((spot) => Math.hypot(spot.x - middle.x, spot.z - middle.z));
    const reach = Math.hypot(debut.position[0] - middle.x, debut.position[2] - middle.z);
    expect(reach).toBeCloseTo(Math.max(...others));
  });
});
