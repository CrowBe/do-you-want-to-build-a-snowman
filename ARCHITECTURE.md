# Snowfolk Village architecture

This proof of concept keeps game rules, content, input, state, and rendering separate without introducing a general-purpose engine.

## Gameplay configuration

The tuning surface is [`src/game/constants.ts`](src/game/constants.ts). Movement, jumping, interaction radii, camera feel, snow-person movement, world size, spawn counts, and landmark positions live there. Small implementation details (such as the joystick radius or house dimensions) stay next to the code that owns them.

## State and rules

[`src/game/state/gameStore.ts`](src/game/state/gameStore.ts) is the single explicit game-state model. It owns the serializable parts of a run: world material instances, inventory, the in-progress snow-person draft, completed snow people, revealed village segments, current mode, and UI interaction target. The child's position is deliberately *not* here — it changes every frame and belongs to `playerRuntime` below, which is where a later persistence adapter would read it from. Draft progress survives closing the workshop during a run. The shape is suitable for a later persistence adapter, but browser storage is not included in the PoC.

Four kinds of per-frame animation state deliberately sit outside the store, in plain modules that no React component subscribes to: [`src/player/playerRuntime.ts`](src/player/playerRuntime.ts) (the child's live position, heading, and whether she is walking or being steered), [`src/world/materials/gatherRuntime.ts`](src/world/materials/gatherRuntime.ts) (treasures mid-flight into the inventory, and the tapped treasure being walked to), [`src/world/village/trailRuntime.ts`](src/world/village/trailRuntime.ts) (how far along its route each walking friend has got), and [`src/world/village/risingRuntime.ts`](src/world/village/risingRuntime.ts) (the pieces of a new place still pushing themselves up out of the snow). All four change every frame and belong to no saved run. Each has exactly one component owning its clock: `Player` for the first two, `SnowPersonActor` for the third — writing progress that `SegmentTrail` only reads — and `RisingPieces` for the fourth. That last one is why a place costs one frame callback rather than the thirty or forty it has pieces: they settle within two seconds, but a `useFrame` each would have stayed subscribed for the rest of the session.

Pure gameplay rules live in focused modules:

- [`src/world/materials/restSpots.ts`](src/world/materials/restSpots.ts) is the hand-authored list of places a treasure can be left — doorsteps, fence rails, the lip of the well — grouped by spawn zone. [`spawnMaterials.ts`](src/world/materials/spawnMaterials.ts) draws from a shuffled bag of them so no two treasures share a spot.
- [`src/snowpeople/building/construction.ts`](src/snowpeople/building/construction.ts) validates a loadout and derives a snow person's personality, animation values, route, and capabilities.
- [`src/world/village/segmentDefinitions.ts`](src/world/village/segmentDefinitions.ts) holds the segment, wall and gate tables, and scores a completed friend's traits against the places they could still open.
- [`src/world/village/boundaries.ts`](src/world/village/boundaries.ts) turns those tables into wall colliders, and [`trailPath.ts`](src/world/village/trailPath.ts) turns a route into the sampled path, its walkable stretches, and its length.

React components call these rules and render their results. Per-frame transient values (physics handles, character stride, camera interpolation) stay in refs instead of causing React renders.

## World and content definitions

The compact hand-authored village is in [`src/world/village`](src/world/village). It uses simple procedural geometry and Rapier colliders. Its fixed contents — cottages, pines, lamp posts and the footprints a path must not run through — are data in [`villageLayout.ts`](src/world/village/villageLayout.ts) rather than inline JSX, so the routes friends walk can be checked against them. Material spawn constraints refer to semantic zones rather than arbitrary world-wide coordinates.

## Opening a new place

There are five authored places beyond the starting village, and reaching one is a journey rather than a cut. When a friend is finished:

1. `segmentDefinitions.ts` picks where they go. A place is out of the running if it is already open, if another friend is already walking to it, or if the place it hangs off has not risen yet. With nothing left, the friend takes a spot around the square and `segmentId` is `null` — nobody is ever sent to a door that is already open.
2. The gate in the boundary wall opens **immediately**, not on arrival, so the child can follow.
3. The friend walks the segment's hand-authored `route`, and [`SegmentTrail.tsx`](src/world/village/SegmentTrail.tsx) opens a path behind them against the same line: packed snow pressing flat, banks parting either side, lanterns catching light as the frontier passes, and the walkable ground itself arriving one leg at a time so nobody outruns the path.
4. On arrival the place rises out of the snow, piece by piece, out of the shared kit in [`segmentKit.tsx`](src/world/village/segmentKit.tsx).

`Starfall Overlook` is reached through the Whispering Glade rather than from the village, which is what `requires` and `trailFrom` exist for: its doorway is cut in the glade's far wall, and its path is only drawn from where the glade's path ended.

`trailPath.test.ts` guards the placement invariants that are easy to break by hand: every authored route stays a path's width clear of every cottage, pine, lamp post and fence; every route passes through the doorway it opens; and its walkable stretches cover the whole of it.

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

1. Add the segment ID to `VillageSegmentId`, and its entry to `VILLAGE_SEGMENTS` — name, the traits that should prefer it, the route a friend walks, the gate it cuts, and the clearing the distant treeline must leave for it.
2. Add its own walls to `VILLAGE_WALLS`, owned by the segment so they arrive with it. A place reached through another one names that one in `requires` and cuts its gate in that segment's wall.
3. Build its geometry in `src/world/village/expansions/`, out of `segmentKit.tsx`, and register the component in `VillageExpansions.tsx`.
4. Add a spawn zone with its rest spots, and a treasure of its own that names the segment in `requiresSegment`.

Nothing in `Village.tsx` needs touching: walls, gates and trails are all derived from the tables. `trailPath.test.ts` and `boundaries.test.ts` will fail if the new route runs through a cottage or the new gate misses its wall.

## Input and rendering decisions

`src/input/inputController.ts` normalizes keyboard and touch into `move`, `jump`, `interact`, camera orbit, and camera zoom actions. Player gameplay never checks DOM keys directly. Movement is projected through the current camera yaw in `src/player/movement.ts`, so left/right remains screen-relative after orbiting. Rapier owns grounding, gravity, house/tree boundaries, and the player collider.

Three decisions exist because a phone has one thumb and no hover:

- **Nothing precise is ever required twice.** Treasures gather on proximity, so collecting is one imprecise action (walk near) instead of two precise ones (line up, then find a button). Tapping a treasure hands the walk to `Player`, which steers until it arrives, the player takes over, or the route stops making progress — there is no path-finding, so a blocked walk is abandoned rather than ground into a wall.
- **The stick comes to the thumb.** `TouchControls.tsx` plants a floating joystick wherever a touch lands in the lower-left; `src/input/joystick.ts` holds the deadzone and response curve as pure functions, so the feel is unit-tested rather than eyeballed.
- **The camera steers itself when it has to.** `src/rendering/cameraFraming.ts` keeps the framing maths pure: the shortest-arc turn used to swing the camera behind a thumb-steered child, and the screen-shape corrections that keep her a usable size on a phone. `FollowCamera.tsx` is the thin frame-loop adapter over it. Auto-align only engages for touch or self-steering, since keyboard players have a second hand and expect the camera to stay put.

The player controller and model are intentionally separate: `src/player/Player.tsx` owns physics, interaction, and animation timing, while `src/player/ChildModel.tsx` owns the child’s layered geometry and named articulation points.

**No component may mount a light.** Three.js keys shader programs on the number of lights in the scene, so mounting one recompiles every material there is — and when nothing shared a material, opening a new place used to recompile thousands of shaders inside one frame and stall for seconds. Lamps, ovens, braziers and gates *claim* from the fixed pool in [`src/rendering/lightPool.ts`](src/rendering/lightPool.ts) instead, and [`PointLightPool`](src/rendering/PointLightPool.tsx) lights the claims nearest the camera. `npm run perf:census` fails if the light count ever moves again.

**No component may write a material in JSX.** The other half of the same problem: every `<meshStandardMaterial color="#eef4f9" roughness={1} />` is its own object with its own compiled program, and the same snow white was written well over a hundred times, so the world carried one material and one geometry per mesh. Surfaces and shapes come from [`src/rendering/sharedSurfaces.ts`](src/rendering/sharedSurfaces.ts) — `surfaces.standard({ color: "#eef4f9", roughness: 1 })` and `shapes.box(1, 2, 3)` hand back the same object every time they are asked for the same thing. The census has a ceiling on both counts.

There is one exception, and it is a sharp one: **a material that is animated has to be private.** A shared material belongs to every mesh using it, so writing to one writes to all of them — share the material a treasure fades in and every treasure in the world flashes together. The handful of things that animate their own material stay written as JSX for exactly that reason, and each says so where it sits. `DetailGround`'s plane is the same story for geometry: it displaces its own vertices.

**A prop that repeats and moves as one is described in [`RepeatedProp`](src/rendering/RepeatedProp.tsx)** — a platform's perimeter bank, a bunting string, a woodpile, the distant ridges — as a list of positions rather than a list of meshes. Repeats that animate separately do not belong there: crates that rise a fraction of a second apart each need their own transform. `RepeatedProp` owns the decision of *how* those repeats are drawn, in one word: batching them into an `InstancedMesh` is the obvious answer and measured 2–3× worse on the reveal frame, so today it draws separate meshes. The measurements, and what would change the answer, are in its doc comment and in [docs/performance.md](docs/performance.md).

Folding a parent group's transform into a repeat is where this goes wrong quietly: an offset written in the group's own turned frame has to be turned back out, or the prop moves. That one has already bitten once — the pines' snow clumps.

`src/rendering/GameCanvas.tsx` creates Three.js's asynchronous `WebGPURenderer` through React Three Fiber. The renderer uses WebGPU when available and its WebGL 2 backend otherwise. R3F is used as the scene composition layer; mutable frame work stays in small adapters such as `Player`, `FollowCamera`, and `SnowPersonActor`.
