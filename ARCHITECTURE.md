# Snowfolk Village architecture

This proof of concept keeps game rules, content, input, state, and rendering separate without introducing a general-purpose engine.

## Gameplay configuration

The tuning surface is [`src/game/constants.ts`](src/game/constants.ts). Movement, jumping, interaction radii, camera feel, snow-person movement, world size, spawn counts, and landmark positions live there. Small implementation details (such as the joystick radius or house dimensions) stay next to the code that owns them.

## State and rules

[`src/game/state/gameStore.ts`](src/game/state/gameStore.ts) is the single explicit game-state model. It owns the serializable parts of a run: player position, world material instances, inventory, the in-progress snow-person draft, completed snow people, revealed village segments, current mode, and UI interaction target. Draft progress survives closing the workshop during a run. The shape is suitable for a later persistence adapter, but browser storage is not included in the PoC.

Two kinds of per-frame animation state deliberately sit outside the store, in plain modules that no React component subscribes to: [`src/player/playerRuntime.ts`](src/player/playerRuntime.ts) (the child's live position, heading, and whether she is walking or being steered) and [`src/world/materials/gatherRuntime.ts`](src/world/materials/gatherRuntime.ts) (treasures mid-flight into the inventory, and the tapped treasure being walked to). Both change every frame and belong to no saved run. `Player` owns the clock for both: it starts gather flights, advances them, and commits each landing to the store, while `WorldMaterials` only reads progress.

Pure gameplay rules live in focused modules:

- [`src/world/materials/restSpots.ts`](src/world/materials/restSpots.ts) is the hand-authored list of places a treasure can be left — doorsteps, fence rails, the lip of the well — grouped by spawn zone. [`spawnMaterials.ts`](src/world/materials/spawnMaterials.ts) draws from a shuffled bag of them so no two treasures share a spot.
- [`src/snowpeople/building/construction.ts`](src/snowpeople/building/construction.ts) validates a loadout and derives a snow person's personality, animation values, destination, and capabilities.
- [`src/world/village/segmentDefinitions.ts`](src/world/village/segmentDefinitions.ts) scores a completed friend's traits and chooses an unrevealed authored destination.

React components call these rules and render their results. Per-frame transient values (physics handles, character stride, camera interpolation) stay in refs instead of causing React renders.

## World and content definitions

The compact hand-authored village is in [`src/world/village`](src/world/village). It uses simple procedural geometry and Rapier colliders. `VillageExpansions.tsx` contains revealable segments that rise from the snow when a friend arrives at their assigned edge point; `Village.tsx` opens the corresponding boundary at the same time. Material spawn constraints refer to semantic zones rather than arbitrary world-wide coordinates.

All collectible content is defined in [`src/snowpeople/materials/materialDefinitions.ts`](src/snowpeople/materials/materialDefinitions.ts). A definition declares its compatible slot, display/model variant, colours, traits, spawn zone, and optional segment requirement. World pickups and snow-person construction both consume the same definitions.

## Construction

The construction rules are in `src/snowpeople/building/construction.ts`; the touch-friendly selection UI is `src/ui/BuilderPanel.tsx`; and the assembled 3D character is `src/snowpeople/SnowPersonModel.tsx`. A draft first gains three snow layers one tap at a time, then accepts any compatible collected part independently. `DraftSnowPerson.tsx` reflects every change in the 3D world. The builder only produces a complete `SnowPersonLoadout` after all five part slots are filled; appearance, behaviour, and destination are derived from those IDs rather than stored as bespoke scene objects.

## Collectibles in the world

A treasure lying in the village is described by three pieces that compose:

- A **rest spot** ([`restSpots.ts`](src/world/materials/restSpots.ts)) says *where* — a world point, a facing, and whether the surface is snow or a prop.
- A **rest pose** ([`restPoses.ts`](src/world/materials/restPoses.ts)) says *how it lies* for that model — a branch lies down, a bucket stands, flowers grow up out of a drift. Poses are written against `MaterialShape`'s `"rest"` context, which is `"pickup"` with every decorative tilt removed so there is a known-neutral orientation to work from.
- `WorldMaterials.tsx` renders the two together, presses a scuff of snow around the item, and fades a glow in only as the child approaches.

`spawnMaterials.test.ts` guards the placement invariants that are easy to break by hand: no spot inside the child's opening gather radius, none inside the build circle, none swallowed by a snow drift (checked against the real drift layout exported from `VillageGround.tsx`), and no two treasures on one spot.

## Adding a material

1. Add one definition to `MATERIAL_DEFINITIONS` with a compatible slot, model variant, traits, and spawn zone.
2. Add its desired count to `MATERIAL_SPAWN_COUNTS`, and enough rest spots in that zone to stay ahead of the count.
3. If it uses an existing `MaterialModel`, no construction logic changes are needed. A genuinely new shape needs one rendering case in `MaterialShape.tsx`, a new `MaterialModel` union member, and a resting pose in `restPoses.ts`.

The item will then spawn, appear in inventory, become selectable for compatible slots, render on completed snow people, and contribute its traits automatically.

## Adding a village segment

1. Add the segment ID and destination metadata to `segmentDefinitions.ts`, including the trait scoring that should prefer it.
2. Add its rising geometry and fixed colliders to `VillageExpansions.tsx`.
3. Open a matching boundary and add outer collision walls in `Village.tsx`.
4. Add any segment-exclusive spawn zone to `spawnMaterials.ts` and reference the segment from its material definitions.

The selector always prefers an unrevealed option, so the first completed friends expand the village instead of choosing the same authored piece repeatedly.

## Input and rendering decisions

`src/input/inputController.ts` normalizes keyboard and touch into `move`, `jump`, `interact`, camera orbit, and camera zoom actions. Player gameplay never checks DOM keys directly. Movement is projected through the current camera yaw in `src/player/movement.ts`, so left/right remains screen-relative after orbiting. Rapier owns grounding, gravity, house/tree boundaries, and the player collider.

Three decisions exist because a phone has one thumb and no hover:

- **Nothing precise is ever required twice.** Treasures gather on proximity, so collecting is one imprecise action (walk near) instead of two precise ones (line up, then find a button). Tapping a treasure hands the walk to `Player`, which steers until it arrives, the player takes over, or the route stops making progress — there is no path-finding, so a blocked walk is abandoned rather than ground into a wall.
- **The stick comes to the thumb.** `TouchControls.tsx` plants a floating joystick wherever a touch lands in the lower-left; `src/input/joystick.ts` holds the deadzone and response curve as pure functions, so the feel is unit-tested rather than eyeballed.
- **The camera steers itself when it has to.** `src/rendering/cameraFraming.ts` keeps the framing maths pure: the shortest-arc turn used to swing the camera behind a thumb-steered child, and the screen-shape corrections that keep her a usable size on a phone. `FollowCamera.tsx` is the thin frame-loop adapter over it. Auto-align only engages for touch or self-steering, since keyboard players have a second hand and expect the camera to stay put.

The player controller and model are intentionally separate: `src/player/Player.tsx` owns physics, interaction, and animation timing, while `src/player/ChildModel.tsx` owns the child’s layered geometry and named articulation points.

`src/rendering/GameCanvas.tsx` creates Three.js's asynchronous `WebGPURenderer` through React Three Fiber. The renderer uses WebGPU when available and its WebGL 2 backend otherwise. R3F is used as the scene composition layer; mutable frame work stays in small adapters such as `Player`, `FollowCamera`, and `SnowPersonActor`.
