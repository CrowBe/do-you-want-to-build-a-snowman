import { MATERIAL_SPAWN_COUNTS } from "../../game/constants";
import type { SpawnZoneId, Vec3, WorldMaterial } from "../../game/types";
import { MATERIAL_DEFINITIONS } from "../../snowpeople/materials/materialDefinitions";

interface SpawnZone {
  center: Vec3;
  halfSize: readonly [number, number];
}

const SPAWN_ZONES: Record<SpawnZoneId, readonly SpawnZone[]> = {
  garden: [
    { center: [6.7, 0.16, -1.8], halfSize: [1.8, 1.45] },
    { center: [-7.8, 0.16, -5.8], halfSize: [1.2, 1.1] },
  ],
  trees: [
    { center: [-10, 0.16, 2.6], halfSize: [1.3, 4] },
    { center: [10.2, 0.16, 3.4], halfSize: [1.25, 3.6] },
    { center: [-1.2, 0.16, 6.4], halfSize: [2.7, 1.1] },
  ],
  houses: [
    { center: [-7.1, 0.16, -3.6], halfSize: [2.2, 1.1] },
    { center: [7.1, 0.16, -4.2], halfSize: [2.1, 1.15] },
    { center: [-7.2, 0.16, 4.7], halfSize: [1.8, 1.15] },
    { center: [7.1, 0.16, 4.2], halfSize: [1.85, 1.2] },
  ],
  woodlandGlade: [
    { center: [0, 0.16, 17.2], halfSize: [4.8, 2.4] },
  ],
  frostfairMarket: [
    { center: [17.2, 0.16, 5], halfSize: [2.4, 4.5] },
  ],
};

const createRandom = () => {
  let seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
  return () => {
    seed += 0x6d2b79f5;
    let value = seed;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
};

export const createMaterialSpawns = (): WorldMaterial[] => {
  const random = createRandom();
  const spawns: WorldMaterial[] = [];

  for (const material of MATERIAL_DEFINITIONS) {
    const count = MATERIAL_SPAWN_COUNTS[material.id as keyof typeof MATERIAL_SPAWN_COUNTS] ?? 1;
    const zones = SPAWN_ZONES[material.spawnZone];

    for (let index = 0; index < count; index += 1) {
      const zone = zones[Math.floor(random() * zones.length)];
      const x = zone.center[0] + (random() * 2 - 1) * zone.halfSize[0];
      const z = zone.center[2] + (random() * 2 - 1) * zone.halfSize[1];

      spawns.push({
        instanceId: `${material.id}-${index}-${Math.floor(random() * 1_000_000)}`,
        definitionId: material.id,
        position: [x, zone.center[1], z],
        rotation: random() * Math.PI * 2,
      });
    }
  }

  return spawns;
};
