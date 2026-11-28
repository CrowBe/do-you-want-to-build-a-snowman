# Snowfolk Village architecture

Two halves. `src/engine` is the **harness**: a game-agnostic three.js layer that knows about stages, shared surfaces, a fixed light pool, per-frame runtimes, an orbiting chase camera, normalised input and a scene census — and nothing about snow. Everything else is this village, standing on it.

The rule between them is one-directional and enforced by lint (`no-restricted-imports` in [`eslint.config.js`](eslint.config.js)): a game may import the harness, the harness may import nothing of a game. Where the harness needs a number it takes it as an argument — a `StageProfile`, a `CameraProfile`, a light budget; where it needs a value it takes a handle — a `ChaseTarget`, the store the census drives a run with. [`src/engine/index.ts`](src/engine/index.ts) is the whole of what a game may use. A test that needs both halves belongs on the game's side: the frame-runtime registry is tested inside `src/engine` against runtimes of its own, and the village's five in [`src/game/systems/frameRuntimes.test.ts`](src/game/systems/frameRuntimes.test.ts).

The domain vocabulary — treasure, place, snow friend, loadout, frame runtime, stage profile — is in [GLOSSARY.md](GLOSSARY.md). The measurements behind the rendering rules are in [docs/performance.md](docs/performance.md).

## Where things live

| Path | What is in it |
| --- | --- |
| `src/engine` | The harness. Stage, surfaces, light pool, frame-runtime registry, chase camera, input, census. |
| `src/game` | Tuning constants, the store, shared types, cross-cutting tests. |
| `src/world/village` | The village and the eight places: layout tables, walls, gates, trails, expansion geometry. |
| `src/world/materials` | Treasures in the world: rest spots, rest poses, the spawn economy, gathering. |
| `src/snowpeople` | Material definitions, construction rules, identity, the assembled 3D character. |
| `src/player` | The child: physics and clocks, the walk pose, the model. |
| `src/rendering` | This village's stage profile, atmosphere, procedural textures, the canvas. |
| `src/ui` | HUD, builder panel, overlays, touch controls. |
| `scripts` | The performance harness: census, timings, screenshots. |

## Gameplay configuration

The tuning surface is [`src/game/constants.ts`](src/game/constants.ts). Movement, jumping, interaction radii, snow-person movement, world size, the spawn economy's rates and caps, and landmark positions live there. Small implementation details (such as the joystick radius or house dimensions) stay next to the code that owns them.

Two things deliberately do *not* live there. How the village is lit, framed and simulated is [`src/rendering/villageStage.ts`](src/rendering/villageStage.ts) — one `StageProfile`, one `CameraProfile` and one `PhysicsProfile` the harness reads whole, rather than fifty lines of JSX and a dozen loose constants. And a treasure's odds and opening count are fields on its own definition (see *The item economy*), not a separate table keyed by hand-typed ids.

## State and rules

[`src/game/state/gameStore.ts`](src/game/state/gameStore.ts) is the single explicit game-state model. It owns the serializable parts of a run: world material instances, inventory, the in-progress snow-person draft, completed snow people, revealed village segments, current mode, and UI interaction target. The child's position is deliberately *not* here — it changes every frame and belongs to `playerRuntime` below, which is where a later persistence adapter would read it from. Draft progress survives closing the workshop during a run. The shape is suitable for a later persistence adapter, but browser storage is not included in the PoC.

Five **frame runtimes** sit outside the store, in plain modules that no React component subscribes to:

| Runtime | What it holds | Whose clock ticks it |
| --- | --- | --- |
| [`playerRuntime.ts`](src/player/playerRuntime.ts) | The child's live position and heading, and whether she is walking or being steered | `Player` |
| [`gatherRuntime.ts`](src/world/materials/gatherRuntime.ts) | Treasures mid-flight into the inventory, and the tapped treasure being walked to | `Player` |
| [`spawnRuntime.ts`](src/world/materials/spawnRuntime.ts) | How overdue the next treasure is | `MaterialSpawner` |
| [`trailRuntime.ts`](src/world/village/trailRuntime.ts) | How far along its route each walking friend has got | `SnowPersonActor` writes it, `SegmentTrail` only reads |
| [`risingRuntime.ts`](src/world/village/risingRuntime.ts) | The pieces of a new place still pushing themselves up out of the snow | `RisingPieces` |

All five change every frame and belong to no saved run, and all five are declared with `defineFrameRuntime` from the harness, which registers each one's reset as it is defined — a runtime that exists is a runtime `resetGame` resets, because it calls `frameRuntimes.resetAll()` rather than a hand-written list. The registry deliberately does not *advance* runtimes: which component owns a clock, and where its `delta` comes from, is that component's business, and a scheduler in the registry would take an ordering decision that belongs at the call site.

`risingRuntime` is why a place costs one frame callback rather than the thirty or forty it has pieces: they settle within two seconds, but a `useFrame` each would have stayed subscribed for the rest of the session. A piece drops out of the registry when it lands, so a settled village leaves the driver immediately.

Pure gameplay rules live in focused modules:

- [`src/world/materials/restSpots.ts`](src/world/materials/restSpots.ts) is the hand-authored list of places a treasure can be left — doorsteps, fence rails, the lip of the well — grouped by spawn zone. [`spawnMaterials.ts`](src/world/materials/spawnMaterials.ts) draws from a shuffled bag of them so no two treasures share a spot, and decides what the village produces next.
- [`src/snowpeople/building/identity.ts`](src/snowpeople/building/identity.ts) turns a loadout into the friend it makes: their name, their title, and the signature that says how they were rolled and what their face does.
- [`src/snowpeople/building/construction.ts`](src/snowpeople/building/construction.ts) validates a loadout and derives a snow person's personality, animation values, route, and capabilities.
- [`src/world/village/segmentDefinitions.ts`](src/world/village/segmentDefinitions.ts) holds the segment, wall and gate tables, and scores a completed friend's traits against the places they could still open.
- [`src/world/village/boundaries.ts`](src/world/village/boundaries.ts) turns those tables into wall colliders, and reads back off the same tables the room each place occupies — which is what "where is she allowed to be" means, and what the boundary is tested against. [`trailPath.ts`](src/world/village/trailPath.ts) turns a route into the sampled path and its length.

React components call these rules and render their results. Per-frame transient values (physics handles, character stride, camera interpolation) stay in refs instead of causing React renders.

## World and content definitions

The compact hand-authored village is in [`src/world/village`](src/world/village). It uses simple procedural geometry and the harness's box colliders. Its fixed contents — cottages, pines, lamp posts and the footprints a path must not run through — are data in [`villageLayout.ts`](src/world/village/villageLayout.ts) rather than inline JSX, so the routes friends walk can be checked against them. Material spawn constraints refer to semantic zones rather than arbitrary world-wide coordinates.

## Opening a new place

There are eight authored places beyond the starting village, and reaching one is a journey rather than a cut. Five hang off the village's own boundary; three hang off another place, so the map unfolds in layers rather than spraying out from one hub — and the sledding run is two layers out, past the glade and the overlook both. When a friend is finished:

1. `segmentDefinitions.ts` picks where they go. A place is out of the running if it is already open, if another friend is already walking to it, or if the place it hangs off has not risen yet. With nothing left, the friend takes a spot around the square and `segmentId` is `null` — nobody is ever sent to a door that is already open.
2. The gate in the boundary wall opens **immediately**, not on arrival, so the child can follow — and the walls of the place being opened go up on the same beat. A doorway into a place whose own walls have not arrived yet is a hole in the boundary, and what is through it is open snowfield to the horizon.
3. The friend walks the segment's hand-authored `route`, and [`SegmentTrail.tsx`](src/world/village/SegmentTrail.tsx) opens a path behind them against the same line: packed snow pressing flat, banks parting either side, lanterns catching light as the frontier passes, and the packed surface of the path arriving one leg at a time behind them.
4. On arrival the place rises out of the snow, piece by piece, out of the shared kit in [`segmentKit.tsx`](src/world/village/segmentKit.tsx).

`Starfall Overlook` is reached through the Whispering Glade rather than from the village, which is what `requires` and `trailFrom` exist for: its doorway is cut in the glade's far wall, and its path is only drawn from where the glade's path ended. `Candlewick Workshop` hangs off the market the same way, and `Sugarloaf Slopes` off the overlook — so its walk is village, glade, ridge, run.

`trailPath.test.ts` guards the placement invariants that are easy to break by hand: every authored route stays a path's width clear of every cottage, pine, lamp post and fence; and every route passes through the doorway it opens.

## Where the child may go

Two rules, and between them they say everything about the edges of the world:

- **There is floor everywhere.** One collider, `WORLD_FLOOR_HALF_SIZE` across, reaching past the furthest place there is. No place brings its own slab, and no trail does either: a slab that stops short of its own wall is a hole, and a hole under an open gate drops the child out of the world.
- **Walls decide the rest.** Every room is closed: the village by its four sides, each place by the three walls it owns plus the wall it hangs off, with the doorway cut where a gate says.

Neither rule can be eyeballed from a table of numbers, so `boundaries.test.ts` checks them the way a player would find the gap — it floods the world from where the child starts and looks at where the water reaches, for an untouched village, for each place while a friend is still walking to it, and for the finished world. Anywhere the flood arrives that no room contains is a way out; anywhere a place's route ends that it cannot reach is a door that never opened. The child is a point in that test and the walls are their true size, which is the most generous reading there is: what a point cannot slip through, a body half a metre across certainly cannot.

All collectible content is defined in [`src/snowpeople/materials/materialDefinitions.ts`](src/snowpeople/materials/materialDefinitions.ts). A definition declares its compatible slot, display/model variant, colours, traits, spawn zone, and optional segment requirement. World pickups and snow-person construction both consume the same definitions.

## The item economy

The world produces treasures at a **rate** rather than holding a fixed pile, so running out of arms is a wait rather than a dead end. The whole of it is three settings in [`constants.ts`](src/game/constants.ts) plus one pure function.

- `startingCount` on a definition is how many of that treasure are already lying about when a run begins — eleven things between them, exactly one of them decorative. `MATERIAL_STARTING_KIT` is derived from those fields.
- `weight` on a definition is its share of the odds of being the next one produced, and `MATERIAL_SPAWN_WEIGHTS` is derived the same way. Both are read off the definitions rather than out of a table keyed by hand-typed ids, where a misspelt key silently means "never spawns". Decoration sits at the bottom, so a finishing touch is something you go somewhere for.
- The tick settings drive [`spawnRuntime.ts`](src/world/materials/spawnRuntime.ts): every few seconds either something appears or the next tick gets likelier, so a dry spell ends itself instead of being luck the player waits through.

Two rules keep it from becoming either a carpet or a deadlock. A **cap** holds the total lying in the world until something is picked up — pressure banked while full is spent the moment there is room, so the village reads as having been waiting — and it rises with each place opened. And `chooseSpawn` weights **the slot the child cannot currently fill**, so running out of arms bends the odds towards arms instead of ending the run.

`chooseSpawn` is a pure function of the world (`spawnMaterials.ts`), which is why it is tested without a scene; `MaterialSpawner` is only the clock and the commit.

### What a place arrives with

A place's own treasure is the rarest thing in the weights table on purpose, so a village that had not got round to producing one yet could otherwise make the reward for a long walk *nothing*. `chooseDebutSpawn` closes that: opening a place puts one of the treasures only that place has into it, there and then, and it does so **whatever the cap says** — a guarantee a full world could veto would not be a guarantee. It lies there already settled rather than pushing itself up out of the snow, because the place is still rising around it.

Being able to exceed the cap is why the ordinary spawner asks `hasWorldRoom` rather than counting free slots: the world can be *above* its ceiling rather than exactly on it, and while it is, the clock keeps running and nothing is rolled. The banked pressure is spent the moment the child has carried enough away to come back under.

## Who a snow friend turns out to be

Every combination of parts is a different character, and that is true **by construction** rather than by hashing and hoping. Each slot owns one piece of the identity:

| what they are wearing | what it names | example |
| --- | --- | --- |
| nose + hat | the given name | `"Pip"` + `"kin"` → Pipkin |
| the arms | the family name | `"bram"` + `"whisk"` → Bramwhisk |
| the finishing touch | the title | the Button-Bright |

Each of the three is injective on the parts feeding it, so the three together cannot collide — `identity.test.ts` walks the whole permutation space and checks it, which is what makes adding a material safe. Arms are read as an unordered pair on purpose: swapping left and right is the same friend holding things the other way round.

The same combination also derives a **signature** — how the three snowballs were rolled, the tint of the snow, the width and curve of the smile, the spacing of the eyes, whether they have rosy cheeks — and `SnowPersonModel` measures every attachment point off that build rather than off fixed numbers. A draft re-derives it on every change, so the half-built friend in the snow circle becomes somebody as parts go on. Tints and cheeks come from short fixed palettes, so a village of them still shares its materials.

## Construction

The construction rules are in `src/snowpeople/building/construction.ts`; the touch-friendly selection UI is `src/ui/BuilderPanel.tsx`; and the assembled 3D character is `src/snowpeople/SnowPersonModel.tsx`. A draft first gains three snow layers one tap at a time, then accepts any compatible collected part independently. `DraftSnowPerson.tsx` reflects every change in the 3D world. The builder only produces a complete `SnowPersonLoadout` after all five part slots are filled; appearance, behaviour, and destination are derived from those IDs rather than stored as bespoke scene objects.

## Collectibles in the world

A treasure lying in the village is described by three pieces that compose:

- A **rest spot** ([`restSpots.ts`](src/world/materials/restSpots.ts)) says *where* — a world point, a facing, and whether the surface is snow or a prop.
- A **rest pose** ([`restPoses.ts`](src/world/materials/restPoses.ts)) says *how it lies* for that model — a branch lies down, a bucket stands, flowers grow up out of a drift. Poses are written against `MaterialShape`'s `"rest"` context, which is `"pickup"` with every decorative tilt removed so there is a known-neutral orientation to work from.
- `WorldMaterials.tsx` renders the two together, presses a scuff of snow around the item, and fades a glow in only as the child approaches.

`spawnMaterials.test.ts` guards the placement invariants that are easy to break by hand: no spot inside the child's opening gather radius, none inside the build circle, none swallowed by a snow drift (checked against the real drift layout exported from `VillageGround.tsx`), and no two treasures on one spot.

## Adding a material

1. Add one definition to `MATERIAL_DEFINITIONS` with a compatible slot, model variant, traits, spawn zone, its `weight`, and its `identity` — the word it contributes to a friend's name or title. An arm needs `identityPair` as well, for a friend carrying two of them; a `startingCount` only if it should be lying about at the start.
2. Add enough rest spots in its zone.
3. If it uses an existing `MaterialModel`, no construction logic changes are needed. A genuinely new shape needs one rendering case in `MaterialShape.tsx`, a new `MaterialModel` union member, and a resting pose in `restPoses.ts`.

The item will then spawn, appear in inventory, become selectable for compatible slots, render on completed snow people, and contribute its traits automatically.

## Adding a village segment

1. Add the segment ID to `VillageSegmentId`, and its entry to `VILLAGE_SEGMENTS` — name, the traits that should prefer it, the route a friend walks, the gate it cuts, and the clearing the distant treeline must leave for it. The village square has four lanes out of it and they are all spoken for; a further place either takes the corner lane nobody is using or, more likely, hangs off a place that already exists.
2. Add its own walls to `VILLAGE_WALLS`, owned by the segment so they arrive with it. A place reached through another one names that one in `requires` and cuts its gate in that segment's wall.
3. Build its geometry in `src/world/village/expansions/`, out of `segmentKit.tsx`, and register the component in `VillageExpansions.tsx`.
4. Add a spawn zone with its rest spots, and a treasure of its own that names the segment in `requiresSegment` — that treasure is also what the place hands out the moment it rises, so a place without one opens empty.
5. Add it to the segment lists in `scripts/perf-census.mjs` and `scripts/perf-probe-harness.mjs`, so the census opens it too.

Nothing in `Village.tsx` needs touching: walls, gates and trails are all derived from the tables. `trailPath.test.ts` and `boundaries.test.ts` will fail if the new route runs through a cottage, if the new gate misses its wall, or if the new room does not actually close — a wall that stops short of the corner it was meant to meet is a way out into the snowfield, and the flood in `boundaries.test.ts` is what finds it. `segmentDefinitions.test.ts` will fail if a place-behind-a-place lays its trail over the one it is reached along, or if its own treasure rests outside it.

## Input and rendering decisions

`src/engine/input/inputController.ts` normalizes keyboard and touch into `move`, `jump`, `interact`, camera orbit, and camera zoom actions. Player gameplay never checks DOM keys directly. Movement is projected through the current camera yaw in `src/engine/input/movement.ts`, so left/right remains screen-relative after orbiting. Grounding, gravity, and walls are [`engine/collision.ts`](src/engine/collision.ts): every collider in the world is a fixed box turned about the vertical, registered by `<BoxCollider>` when it mounts, and the child is one upright cylinder stepped against them at a fixed rate. That is the whole of what the game asked of a physics engine, so it is about two hundred lines of tested arithmetic instead of two megabytes of WebAssembly. A ledge under `PLAYER_SHAPE.stepHeight` is stepped onto, which is what makes the jetty and the viewing deck walkable; the body arrives on it in one step and the model eases up after it.

Three decisions exist because a phone has one thumb and no hover:

- **Nothing precise is ever required twice.** Treasures gather on proximity, so collecting is one imprecise action (walk near) instead of two precise ones (line up, then find a button). Tapping a treasure hands the walk to `Player`, which steers until it arrives, the player takes over, or the route stops making progress — there is no path-finding, so a blocked walk is abandoned rather than ground into a wall.
- **The stick comes to the thumb.** `TouchControls.tsx` plants a floating joystick wherever a touch lands in the lower-left; `src/engine/input/joystick.ts` holds the deadzone and response curve as pure functions, so the feel is unit-tested rather than eyeballed.
- **The camera steers itself when it has to.** `src/engine/cameraFraming.ts` keeps the framing maths pure: the shortest-arc turn used to swing the camera behind a thumb-steered child, and the screen-shape corrections that keep her a usable size on a phone. `ChaseCamera.tsx` is the thin frame-loop adapter over it, and it is the harness's rather than the village's — it takes a `CameraProfile` and anything with a live position, heading and steering flags. Auto-align only engages for touch or self-steering, since keyboard players have a second hand and expect the camera to stay put.

**No component may mount a light.** Three.js keys shader programs on the number of lights in the scene, so mounting one recompiles every material there is — with nothing shared, opening a place meant thousands of shaders inside one frame and seconds of frozen picture. Lamps, ovens, braziers and gates *claim* from the fixed pool in [`src/engine/lightPool.ts`](src/engine/lightPool.ts) instead, and [`PointLightPool`](src/engine/PointLightPool.tsx) lights the claims nearest the camera, fading rather than blinking as the child walks away. The budget is `pointLightBudget` on the stage profile, and `npm run perf:census` fails if the light count ever moves again. If a place turns out to want more light, the fix is the budget — never a light outside the pool.

**No component may write a material in JSX.** The other half of the same problem: every `<meshStandardMaterial color="#eef4f9" roughness={1} />` is its own object with its own compiled program, and the same snow white is wanted well over a hundred times. Surfaces and shapes come from [`src/engine/surfaces.ts`](src/engine/surfaces.ts) — `surfaces.standard({ color: "#eef4f9", roughness: 1 })` and `shapes.box(1, 2, 3)` hand back the same object every time they are asked for the same thing. The census has a ceiling on both counts. The options type is `Partial<typeof DEFAULTS>`, so a parameter that is not in the defaults table is an excess-property error at the call site rather than two different surfaces quietly collapsing into whichever was asked for first.

There is one exception, and it is a sharp one: **a material that is animated has to be private.** A shared material belongs to every mesh using it, so writing to one writes to all of them — share the material a treasure fades in and every treasure in the world flashes together. The handful of things that animate their own material stay written as JSX for exactly that reason, and each says so where it sits: the treasures' scuff and glow ring, the rising pieces' puff rings, the chimney, oven and cocoa smoke, and the aurora's ribbons. `DetailGround`'s plane is the same story for geometry: it displaces its own vertices.

**A prop that repeats and moves as one is described in [`RepeatedProp`](src/engine/RepeatedProp.tsx)** — a platform’s perimeter bank, a bunting string, a woodpile, a fence — as a list of positions rather than a list of meshes. Repeats that animate separately do not belong there: crates that rise a fraction of a second apart each need their own transform. `RepeatedProp` owns the decision of *how* those repeats are drawn, in one word: batching them into an `InstancedMesh` is the obvious answer and measures 2–3× worse on the reveal frame, so today it draws separate meshes. The measurements, and what would change the answer, are in its doc comment and in [docs/performance.md](docs/performance.md).

Folding a parent group's transform into a repeat is where this goes wrong quietly: an offset written in the group's own turned frame has to be turned back out, or the prop moves.

[`Stage`](src/engine/Stage.tsx) creates Three.js's asynchronous `WebGPURenderer` through React Three Fiber, tone-maps it, turns on soft shadows, mounts the light pool and installs the census probe. It also steps the pixel ratio down on a device that cannot hold the frame rate (`adaptiveResolution.ts`, pure and tested), and, when the profile asks for `post`, draws the frame through a bloom-and-vignette pipeline (`PostStage.tsx`). The renderer uses WebGPU when available and its WebGL 2 backend otherwise. What is left in `GameCanvas.tsx` is the one thing only this game can say — what is in the world, and which of it is physical. R3F is the scene composition layer; mutable frame work stays in small adapters such as `Player`, `ChaseCamera`, and `SnowPersonActor`.

## The child

She is three files, and they are separate on purpose.

[`Player.tsx`](src/player/Player.tsx) owns physics, interaction, and the clocks: how much of a walk she is doing, how hard she is turning, how far off the ground she is. All three are smoothed rather than switched, so starting, stopping and jumping are blends and never snaps. Her pace comes from the velocity the collision step actually resolved rather than from the stick, so walking into a wall stops the walk instead of running on the spot.

[`childPose.ts`](src/player/childPose.ts) turns those into a pose, as a pure function of one phase angle. It is separate because the walk is arithmetic, and arithmetic can be tested: that each arm swings against the leg below it, that a knee never folds the wrong way and folds while the foot is being carried rather than while it takes her weight, that her hips rise twice a cycle, and that she looks into a turn. What makes a body read as *walking* is mostly the parts that lag — the fold of a knee, shoulders turning against hips, a plait arriving a beat after the head it hangs off — and none of that is checkable by eye.

The one thing the walk deliberately does *not* have is lean. A character the camera rides cannot pitch into a walk or bank into a turn: the chase camera holds her in the middle of the frame, so her lean is the village tilting and her sway is the whole horizon rocking. On the ground she stays upright and travels straight; the only pitch in her is the one a jump has, and the tests hold her there.

[`ChildModel.tsx`](src/player/ChildModel.tsx) is her geometry and the rig `Player` turns. Three things about it are deliberate:

- **She is built from nine unit shapes.** Every lump of her is the same sphere, capsule, band or ring at a different scale, so a hundred meshes cost nine geometry buffers between them. Distinct geometries are a count the census asserts, and forty hand-sized `sphere(0.145, 12, 8)` calls would spend forty of them on shapes nothing else will ever ask for.
- **She is the only textured thing in the village.** Her wool, her fleece trim and her coat cloth carry a colour map *and* a normal map from [`proceduralTextures.ts`](src/rendering/proceduralTextures.ts), because the low sun catching one side of every stitch is the whole difference between a knitted hat and a blue ball — and she is the one object the camera is always near enough for it to matter. Both maps are drawn by one pass over the same canvas, so the ridges in the normals cannot drift away from the ridges in the colour. The maps are built lazily, so a build that never asks for one never draws it.
- **`collectJoints` resolves the rig once.** `getObjectByName` walks the whole subtree, and she has twenty joints on a hundred meshes.

Only her big forms cast shadows — head, hat, coat, hood, pack, limbs, mittens, boots. A fleece cuff inside a boot's own shadow is a draw call for nothing.

Every feature on her face sits *on* her skull rather than in it, and the numbers are what say which: the head is an ellipsoid 0.373 deep, so a nose written at 0.32 is inside her head and invisible. Those numbers are also why the head is resized by scaling the whole `head` joint — `HEAD_SCALE` — rather than by moving `HEAD_RADIUS`: the face, the hair, the plaits and the hat are all measured off that radius in a hundred places, and scaling the joint takes them all down together while leaving the neck where it is.
