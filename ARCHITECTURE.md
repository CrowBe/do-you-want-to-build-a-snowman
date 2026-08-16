# Snowfolk Village architecture

This proof of concept keeps game rules, content, input, state, and rendering separate without introducing a general-purpose engine.

## Gameplay configuration

The tuning surface is [`src/game/constants.ts`](src/game/constants.ts). Movement, jumping, interaction radii, camera feel, snow-person movement, world size, spawn counts, and landmark positions live there. Small implementation details (such as the joystick radius or house dimensions) stay next to the code that owns them.

## State and rules

[`src/game/state/gameStore.ts`](src/game/state/gameStore.ts) is the single explicit game-state model. It owns the serializable parts of a run: player position, world material instances, inventory, the in-progress snow-person draft, completed snow people, revealed village segments, current mode, and UI interaction target. Draft progress survives closing the workshop during a run. The shape is suitable for a later persistence adapter, but browser storage is not included in the PoC.

Pure gameplay rules live in focused modules:

- [`src/world/materials/spawnMaterials.ts`](src/world/materials/spawnMaterials.ts) places material instances within named, sensible village zones.
- [`src/snowpeople/building/construction.ts`](src/snowpeople/building/construction.ts) validates a loadout and derives a snow person's personality, animation values, destination, and capabilities.
- [`src/world/village/segmentDefinitions.ts`](src/world/village/segmentDefinitions.ts) scores a completed friend's traits and chooses an unrevealed authored destination.

React components call these rules and render their results. Per-frame transient values (physics handles, character stride, camera interpolation) stay in refs instead of causing React renders.

## World and content definitions

The compact hand-authored village is in [`src/world/village`](src/world/village). It uses simple procedural geometry and Rapier colliders. `VillageExpansions.tsx` contains revealable segments that rise from the snow when a friend arrives at their assigned edge point; `Village.tsx` opens the corresponding boundary at the same time. Material spawn constraints refer to semantic zones rather than arbitrary world-wide coordinates.

All collectible content is defined in [`src/snowpeople/materials/materialDefinitions.ts`](src/snowpeople/materials/materialDefinitions.ts). A definition declares its compatible slot, display/model variant, colours, traits, spawn zone, and optional segment requirement. World pickups and snow-person construction both consume the same definitions.

## Construction

The construction rules are in `src/snowpeople/building/construction.ts`; the touch-friendly selection UI is `src/ui/BuilderPanel.tsx`; and the assembled 3D character is `src/snowpeople/SnowPersonModel.tsx`. A draft first gains three snow layers one tap at a time, then accepts any compatible collected part independently. `DraftSnowPerson.tsx` reflects every change in the 3D world. The builder only produces a complete `SnowPersonLoadout` after all five part slots are filled; appearance, behaviour, and destination are derived from those IDs rather than stored as bespoke scene objects.

## Adding a material

1. Add one definition to `MATERIAL_DEFINITIONS` with a compatible slot, model variant, traits, and spawn zone.
2. Add its desired count to `MATERIAL_SPAWN_COUNTS`.
3. If it uses an existing `MaterialModel`, no construction logic changes are needed. A genuinely new shape needs one rendering case in `MaterialShape.tsx` and a new `MaterialModel` union member.

The item will then spawn, appear in inventory, become selectable for compatible slots, render on completed snow people, and contribute its traits automatically.

## Adding a village segment

1. Add the segment ID and destination metadata to `segmentDefinitions.ts`, including the trait scoring that should prefer it.
2. Add its rising geometry and fixed colliders to `VillageExpansions.tsx`.
3. Open a matching boundary and add outer collision walls in `Village.tsx`.
4. Add any segment-exclusive spawn zone to `spawnMaterials.ts` and reference the segment from its material definitions.

The selector always prefers an unrevealed option, so the first completed friends expand the village instead of choosing the same authored piece repeatedly.

## Input and rendering decisions

`src/input/inputController.ts` normalizes keyboard and touch into `move`, `jump`, `interact`, camera orbit, and camera zoom actions. Player gameplay never checks DOM keys directly. Movement is projected through the current camera yaw in `src/player/movement.ts`, so left/right remains screen-relative after orbiting. Rapier owns grounding, gravity, house/tree boundaries, and the player collider.

The player controller and model are intentionally separate: `src/player/Player.tsx` owns physics, interaction, and animation timing, while `src/player/ChildModel.tsx` owns the child’s layered geometry and named articulation points.

`src/rendering/GameCanvas.tsx` creates Three.js's asynchronous `WebGPURenderer` through React Three Fiber. The renderer uses WebGPU when available and its WebGL 2 backend otherwise. R3F is used as the scene composition layer; mutable frame work stays in small adapters such as `Player`, `FollowCamera`, and `SnowPersonActor`.
