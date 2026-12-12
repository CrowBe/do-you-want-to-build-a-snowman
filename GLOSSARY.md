# Snowfolk Village

A child wanders a winter village, gathers the things people have left lying about, and builds snow friends out of them. Each friend walks off to open somewhere new. The repository is two halves: a game-agnostic **harness** in `src/engine`, and this village standing on it.

## Language

### The harness

**Harness**:
The game-agnostic half of the repository, in `src/engine`. It may not import anything from the game standing on it; where it needs a number it takes it as an argument.
_Avoid_: engine (as prose), framework, core, platform.

**Stage**:
The scene a game is played in — renderer, tone mapping, shadows, the light pool, the census probe — behind one `StageProfile`.
_Avoid_: canvas, scene root.

**Stage profile**:
The data a game hands the stage to describe how its world is lit and rendered: background, fog, exposure, the light rig, the point-light budget.
_Avoid_: config, settings, theme.

**Frame runtime**:
Mutable per-frame state that no saved run owns — a live position, a flight in progress, a piece still rising. It lives in a plain module nothing subscribes to, exactly one component owns its clock, and it registers its own reset with `defineFrameRuntime`.
_Avoid_: transient state, cache, ref store.

**Light claim**:
A request from something in the world for one of the fixed pool's point lights. Lamps claim; nothing mounts a light, because the light count decides how many shaders are compiled.
_Avoid_: light source, emitter.

**Surface**:
A shared material, handed back identical for the same description. A surface that is animated has to be private, because writing to a shared one writes to every mesh using it.
_Avoid_: material (when the shared cache is meant).

**Census**:
The structural count of a scene — meshes, materials, geometries, shadow casters, and above all lights — asserted by `npm run perf:census`. What predicts a stall is structural, not temporal.
_Avoid_: benchmark, profile, metrics.

### The village

**Treasure**:
A thing lying in the world that can be picked up and built into a snow friend. Gathers itself on proximity; never requires a button.
_Avoid_: item, material, collectible, pickup.

**Rest spot**:
A hand-authored place a treasure can be left — a doorstep, a fence rail, the lip of the well. Says where and which way it faces, not what lies there.
_Avoid_: spawn point, location.

**Rest pose**:
How a given model lies when it is left somewhere: a branch lies down, a bucket stands, flowers grow up out of a drift.

**Snow friend**:
A finished character built from three snow layers and up to five parts. Walks off to open a place, or joins the others around the square if there is nowhere left.
_Avoid_: snowman, NPC, character.

**Loadout**:
The optional parts a snow friend can wear — nose, two arms, headwear, accessory. Appearance, name, personality and destination are all derived from it rather than stored.
_Avoid_: outfit, config, build.

**Identity**:
The name and title a loadout produces. Injective by construction: nose and headwear name them, the arms give a family name, the accessory gives a title, and no two combinations collide.

**Signature**:
The derived look of one snow friend — how the snowballs were rolled, the tint, the smile, the eye spacing. Every attachment point is measured off it.

**Place**:
Somewhere beyond the starting village that a snow friend opens: a room with three of its own walls, one doorway, a route walked to it, and a treasure only found there.
_Avoid_: segment (in prose; `VillageSegmentId` is the code name), zone, level, area.

**Trail**:
The path that opens behind a walking snow friend — packed snow, banks parting, lanterns catching. Drawn against the same line the friend treads.

**Build circle**:
The snow circle in the village square where a draft is shaped. Tap the circle or its picture to walk there and start building.
_Avoid_: workshop, build site.

**Opening kit**:
The treasures already lying about when a run begins, declared per treasure as `startingCount`.
_Avoid_: starting inventory, seed items.
