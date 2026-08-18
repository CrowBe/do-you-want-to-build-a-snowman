# Performance: the reveal stall, and what to do about it

Revealing a new place is the most expensive thing the game does, and it gets
more expensive every time. This is what was measured, what the cause turned out
to be, and the order the fixes are worth doing in.

## How this was measured

A Playwright harness loaded the dev build, exposed the R3F root and the game
store on `window`, and then drove `revealVillageSegment` directly for each of
the five places while recording frame times from inside the render loop and
walking the scene graph for object, material, geometry and light counts. That
harness is now checked in: `scripts/perf-census.mjs` asserts the counts,
`scripts/perf-timings.mjs` prints the timings, and `scripts/perf-shots.mjs` takes
comparable stills.

**The absolute millisecond figures below come from a software rasteriser**
(headless Chromium on SwiftShader), where shader compilation is far slower than
on real hardware. Treat every timing as a *ratio between measurements taken in
the same session*, never as a frame budget. The structural counts —
objects, materials, lights, shadow casters — are hardware-independent and are
the part worth acting on. Rasterisation was scaled down to near nothing
(`setPixelRatio(0.12)`) so that CPU-side costs dominated the timings rather than
software pixel filling.

## What the scene actually contains

| State | Objects | Meshes | Unique materials | Unique geometries | Lights | Shadow casters |
| --- | --- | --- | --- | --- | --- | --- |
| Village only | 2,131 | 1,539 | 1,588 | 1,521 | 9 | 1,001 |
| + Whispering Glade | 2,528 | 1,808 | 1,866 | 1,792 | 18 | 1,192 |
| + Frostfair Market | 2,980 | 2,127 | 2,200 | 2,113 | 26 | 1,458 |
| + Mistlight Harbour | 3,258 | 2,307 | 2,389 | 2,295 | 33 | 1,597 |
| + Emberlight Hollow | 3,623 | 2,536 | 2,637 | 2,526 | 40 | 1,772 |
| + Starfall Overlook | 3,895 | 2,713 | 2,826 | 2,705 | 45 | 1,896 |

Two things stood out.

**Nothing was shared.** 1,539 meshes carried 1,588 distinct materials and 1,521
distinct geometries. Every `<meshStandardMaterial color="#eef4f9" roughness={1}
/>` written in JSX — and the same snow white is written well over a hundred
times — became its own material object with its own shader program.

**Every place added lights.** Point lights went from 4 in the village to 40 with
everything open: braziers, oven mouths, cocoa pots, lantern posts, trail lamps,
gate lanterns.

Both of those are now fixed; the counts as they stand are further down.

## The cause of the stall

Each reveal produced one enormous frame, and each was worse than the last:

| Reveal | Longest frame | Objects added | Lights added |
| --- | --- | --- | --- |
| Whispering Glade | 5,687 ms | 364 | 7 |
| Frostfair Market | 9,048 ms | 452 | 8 |
| Mistlight Harbour | 11,996 ms | 278 | 7 |
| Emberlight Hollow | 16,309 ms | 365 | 7 |
| Starfall Overlook | 20,622 ms | 272 | 5 |

Note that Mistlight adds the *fewest* objects of the first four and still costs
half again what the Glade did. The stall does not track how much a place
contains. It tracks how much is **already in the scene** — which is the
signature of shader recompilation, not of object construction.

Isolating it directly, in one session, against a ~215 ms quiet frame:

| Change made to the live scene | Frame cost |
| --- | --- |
| Add 1 mesh with a fresh geometry and material | no measurable change |
| Add 30 meshes, each with a fresh geometry and material | no measurable change |
| **Add 1 point light** | **2,608 ms** |
| Add a second point light | 2,449 ms |
| Add 1 point light, with all five places open | **14,061 ms** |
| Add 1 mesh, with all five places open | no measurable change |

One point light costs thousands of times what thirty meshes cost, and its cost
grows with the size of the scene rather than with anything about the light.

Three.js keys shader programs on a hash that includes the *number* of lights of
each type. Changing that count bumps the lights state version, which
invalidates every material in the scene — so all 1,600 to 2,800 of them
recompile inside the frame where the new place appears. Because materials are
never shared, the recompile bill is proportional to the total mesh count of the
whole world, and each place that opens makes the next reveal worse.

Adding geometry is close to free. **Adding lights is what costs, and it costs in
proportion to how many materials exist.**

## Steady state, separately

Idle frame time went from 209 ms (village only) to 505 ms with all five places
open — 2.4× the cost for 1.76× the meshes. Shadow casters nearly doubled over
the same span, from 1,001 to 1,896, and every one of them is re-rendered into
the 2048² shadow map on every frame because `shadowMap.autoUpdate` is left on.
The sun never moves; almost all of that work redraws an identical map.

---

## What has landed

**The light pool (fix 1), and with it the stall.** No component mounts a light
any more. [`src/rendering/lightPool.ts`](../src/rendering/lightPool.ts) holds a
claim per lamp, oven, brazier and gate;
[`PointLightPool`](../src/rendering/PointLightPool.tsx) keeps
`POINT_LIGHT_BUDGET` real lights alive from the first frame to the last and
hands them to the claims nearest the camera, fading rather than blinking as the
child walks away. Claims grow from 4 to 38 as the world opens. The light count
does not move.

Measured the same way as above, at the same reduced pixel ratio:

| | Before | After |
| --- | --- | --- |
| Worst frame, first reveal | 5,687 ms | 2,075 ms |
| Worst frame, fifth reveal | 20,622 ms | 2,164 ms |
| Idle, village only | 209 ms | 242 ms |
| Idle, all five open | 505 ms | 361 ms |
| Lights in the scene, village → all five | 9 → 45 | 17 → 17 |

The escalation is gone. A reveal now costs the same whether it is the first or
the fifth, and the fifth is 9.5× cheaper than it was. Steady state with the
whole world open is 29% cheaper, because 12 pooled lights replace 40.

The village alone got 16% *more* expensive, which is the honest cost of the
trade: it only ever wanted 4 lights and now pays for 12 all the time. Budgets of
8, 12 and 16 were measured — 8 and 12 came out within noise of each other, and
12 leaves headroom for a busy square, so 12 it is. 16 was measurably worse and
bought nothing.

**Shared materials and geometries (fix 2).**
[`src/rendering/sharedSurfaces.ts`](../src/rendering/sharedSurfaces.ts) hands back
the same material for the same description and the same geometry for the same
arguments, and the village, the segment kit, the treasures, the snow friends and
the child are all built out of it. Nothing was recoloured to get there: only
parameter sets that were already identical collapse, which is why the count lands
in the hundreds rather than the "few dozen" this document once guessed at — the
snow whites in the village are a dozen slightly different whites, and unifying
them is an art decision, not a refactor.

| | Before | After |
| --- | --- | --- |
| Materials, village → all five | 1,587 → 2,794 | 260 → 539 |
| Geometries, village → all five | 1,520 → 2,673 | 192 → 386 |
| New materials a place brings | 190–330 | 44–61 |
| Idle, village → all five | 433 ms → 607 ms | 405 ms → 526 ms |
| Worst reveal frame, glade / Starfall | 3,650 / 3,509 ms | 3,182 / 3,393 ms |

Idle with the whole world open is 13% cheaper. The reveal frame barely moved, and
that surprise is the most useful thing here — see *What is still outstanding*.

The key is derived from the same resolved options the material is built from, so a
parameter cannot be in one and not the other, and the options type is
`Partial<typeof DEFAULTS>` — a parameter that is not in the defaults table is an
excess-property error at the call site rather than two different surfaces quietly
collapsing into whichever was asked for first.

**One material per animated thing, still.** A shared material belongs to every
mesh using it, so the handful of things that animate their own material stay
written as JSX and say so where they sit: the treasures' scuff and glow ring, the
rising pieces' puff rings, the chimney, oven and cocoa smoke, and the aurora's
ribbons. `DetailGround` keeps its own plane geometry for the same reason.

**The repeats are named, and measured (fix 5) — but not instanced.**
[`RepeatedProp`](../src/rendering/RepeatedProp.tsx) is now the one place a prop
that repeats and moves as one is described: the platforms' perimeter banks (30–40
mounds each, around 180 across the five places), the 58 distant ridges, the outer
snowfield's 70 mounds, the bunting strings, the little pines' tiers, the village
pines' tiers and snow clumps, the build circle's kerb, the fence posts, the jetty
and deck planks, the fishing hut's stilts and nets, and the woodpiles — three of
which were hand-rolled separately and are now one kit prop.

Instancing them, which is what fix 5 asked for and what `DistantTreeline` and
`SnowDrifts` already do, **measured worse and is switched off.** Four
configurations, two runs each:

Best of the runs for each figure, since a worst-frame reading only ever gets
inflated by a one-off hiccup:

| | Instanced meshes, village → all five | Meshes, all five | Glade reveal | Starfall reveal | Idle, all five |
| --- | --- | --- | --- | --- | --- |
| Before any of this | 8 → 18 | 2,681 | 3,650 ms | 3,509 ms | 607 ms |
| Every repeat instanced | 64 → 116 | 1,815 | 10,909 ms | 5,331 ms | 521 ms |
| Only repeats of 12 or more | 13 → 29 | 2,272 | 3,771 ms | 4,399 ms | 516 ms |
| **None batched (shipped)** | 8 → 18 | 2,682 | **3,182 ms** | **3,393 ms** | **521 ms** |

The cost tracks the *number* of instanced meshes rather than how many repeats
they hold — each one carries a one-off cost the first time it is drawn, and a
reveal is precisely the frame where a place's worth of them are first drawn. Idle
frame time came out the same across all four, within noise. So on this rasteriser
instancing buys nothing and costs the one frame this whole document is about.

That is very likely an artefact of measuring on SwiftShader, where the draw calls
a batch saves are nearly free and pipeline and buffer creation is not — the
opposite of a real GPU. `STRATEGY` in `RepeatedProp` is one word in one file and
turns batching back on everywhere, and the call sites already describe their
repeats as data, so trying it again costs nothing. Two things should happen before
it goes back on: re-measure on real hardware, and land fixes 3 and 4 first. A
place that mounts while the friend is still walking pays this cost off the reveal
frame entirely, which changes the trade completely.

Repeats that animate separately can never be batched, and are left as separate
meshes with a note saying why: the crates in a place each rise on their own delay,
and each of a brazier's embers flies its own path.

**One driver for the rising animation (fix 8).**
[`risingRuntime.ts`](../src/world/village/risingRuntime.ts) holds the pieces still
pushing up out of the snow and `RisingPieces` ticks them, so a place costs one
frame callback rather than the 30–40 it has pieces, and the clock is read once a
frame rather than once per piece. A piece drops out of the registry when it lands,
so a settled village leaves the driver immediately. Around 170 frame callbacks
that outlived their animation by the length of the session are gone.

**Per-frame waste in the trail (fix 7).** Instance colours are written once in a
layout effect instead of being re-uploaded every frame, and the frame callback
leaves before doing any work once a path is finished — which is immediately, for
every trail behind an already-open place.

**Dead weight.** `setPlayerPosition` wrote the child's position into the store
five times a second and nothing subscribed to it; the live position lives in
`playerRuntime`, which is where a persistence adapter would read it. `Atmosphere`
had an unused `group` ref.

**Part of the shadow trim (fix 6).** Path stones, grass blades, bunting flags,
crate slats and the snow caps that sit directly on the thing beneath them are
out of the shadow pass: around 270 fewer things drawn into the shadow map every
frame.

**The census (fix 10).** `npm run perf:census` opens every place in a real
browser and fails if the light count moves, if a place adds too many objects in
one commit, or if materials, geometries or shadow casters drift past their
ceilings. [`perfProbe.ts`](../src/rendering/perfProbe.ts) is its dev-only,
read-only half. The ceilings are deliberately tight — the mistake they exist to
catch is somebody writing a material in JSX again, and a loose ceiling would let
a hundred of them back in before it noticed. They were re-set when the readings
were made repeatable; the current figures are at the end of this document.

### What three more places cost

The world is eight places now rather than five. Everything above still holds —
the point of the census is that it kept holding while the world grew by 60%:

| State | Objects | Unique materials | Unique geometries | Lights | Shadow casters |
| --- | --- | --- | --- | --- | --- |
| Village only | 1,749 | 234 | 187 | 17 | 1,006 |
| + the original five places | 3,315 | 480 | 358 | 17 | 1,971 |
| + Snowdrop Orchard | 3,580 | 516 | 381 | 17 | 2,145 |
| + Candlewick Workshop | 3,815 | 547 | 398 | 17 | 2,264 |
| + Sugarloaf Slopes | 4,078 | 572 | 413 | 17 | 2,389 |

The light count did not move, which is the assertion that matters. Materials
grew by 92 for three places — each new place is largely the shared kit, and what
it adds is its own colours. The shadow ceiling went from 2,200 to 2,500: the
five-place world cost 394 casters per place and the eight-place world costs 298,
so the ceiling followed the world rather than the appetite. The new places cast
from their trunks, crowns and platforms and not from their apples, ribbon reels
or marker flags.

Two scripts alongside it are the manual half, for the things a ceiling cannot
assert:

- `node scripts/perf-timings.mjs` prints frame times and counts for one
  place-by-place run.
- `node scripts/perf-shots.mjs <dir>` takes a matched set of stills. Getting these
  worth comparing took some doing: the animation clock is frozen at a fixed
  reading and the frame loop stepped once by hand, the camera is placed directly
  because `FollowCamera` otherwise puts it back every frame, and treasures and
  finished friends are cleared because they spawn from a shuffled bag and stand
  wherever their walk ended. **Diff a run against a second run of the same build
  before reading anything into a before/after diff** — the pooled lights' slot
  assignment and the child's accumulated stride still differ between runs, and on
  the busiest shot that noise alone is 29% of the pixels.

## What is still outstanding

Sharing the materials did not take the rest of the reveal frame, and that is the
most useful thing this round measured. A reveal is still 2.4–3.5 s on the software
rasteriser, essentially where the light pool left it. What is left is *not*
shader compilation any more — a place brings only 44 to 61 genuinely new materials
now, against 190 to 330 before. It is the React commit that mounts 280 to 370
objects and the cost of drawing each of them for the first time.

That is exactly what fixes 3 and 4 are for, and it means they are no longer
"next after 2" — they are the whole remaining reveal frame.

### Phase 1 — the rest of the reveal frame

**3. Warm the pipelines during the walk.** The friend walks for several seconds
before arriving — free lead time that is currently unused. Mount the expansion
invisible when the walk begins, `await renderer.compileAsync(scene, camera)`,
and flip it visible on arrival. This moves first-draw cost off the reveal frame
entirely, and it is now the only thing left that would.

**4. Stagger the commit.** A place is 280–370 objects arriving in a single React
commit. Mount it in three or four tiers across successive frames — platform,
large props, small props, dressing. `RisingPiece.delay` already staggers the
*animation*; this staggers the *mounting* to match, so no frame ever carries the
whole place.

Both want the same piece of plumbing, and it has a gameplay hazard attached — see
the note under the table below.

Landing them would also change the verdict on instancing: the cost that ruled it
out is paid the first time an instanced mesh is drawn, and a place that mounts
during the walk pays that off the reveal frame. Retry `STRATEGY` in
[`RepeatedProp`](../src/rendering/RepeatedProp.tsx) once 3 and 4 are in.

### Phase 2 — steady-state cost

**5. Batch the repeats.** Implemented, measured, and **switched off** — the table
above has the numbers. Every repeated prop is described as data in
`RepeatedProp` now, so this is one word in one file whenever somebody wants to
re-test it. Do that on real hardware, and after 3 and 4.

**6. Finish the shadow pass.** The caster trim is part done and worth
continuing: the treasures, the mugs and coals in the Hollow and the small stones
are still in the pass, and there are over 2,100 things drawn into the shadow map
every frame. The child's own trim came out when she was rebuilt (below): her hem
roll, hood rim, boot cuffs, pack flap and bedroll all cast into the shadow of the
thing they trim, so none of them was ever visible.

The other half — `shadowMap.autoUpdate = false`, with an explicit update when the
world changes — is **blocked, not merely unstarted.** The sun is fixed, but the
child moves constantly, so a static shadow map needs her (and the friends) taken
out of the pass and given a cheap blob shadow first. That is a visual change
someone should look at, not a switch to flip.

**9. Adaptive quality.** `dpr={[1, 1.85]}` is ambitious for a phone. Measure
frame time over a rolling window and step down dpr, then shadow map size
(2048 → 1024), then snowfall count — 220 flakes have their matrices composed on
the CPU and re-uploaded every frame — on a device that cannot hold the frame
rate. This is the safety net that keeps a weak device playable rather than an
optimisation in itself.

## Where each fix stands

| # | Change | Effort | State |
| --- | --- | --- | --- |
| 1 | Constant light count | M | **Done** — the stall no longer escalates |
| 2 | Shared materials/geometries | M | **Done** — 2,826 materials → 539, 13% cheaper idle |
| 7 | Trail per-frame waste | S | **Done** |
| 8 | One rising driver | S | **Done** — ~170 frame callbacks removed |
| 10 | Perf census | S | **Done** — `npm run perf:census`, plus two manual scripts |
| 6 | Shadow casters | S | **Part done** — the child's trim is out; treasures are the rest. `autoUpdate` half still blocked on blob shadows |
| 5 | Batch the repeats | M | **Done and switched off** — measured worse; retry after 3 and 4, on hardware |
| 3 | Compile during the walk | S | **Next**, and now the whole remaining reveal frame |
| 4 | Tiered mounting | S | Falls out of 3 nearly for free |
| 9 | Adaptive quality | M | Floor under weak devices |

Fixes 3 and 4 want the same piece of plumbing, which is worth naming before
either is started: a place has to mount *before* it is revealed, while the friend
is still walking, so its pipelines can be compiled and its objects committed
across several frames. Mounting early is mostly free — `RisingPiece` reads
`revealedAt`, and a place whose reveal has not happened yet already draws itself
collapsed — but its **colliders must not** mount early, or the child can follow
the friend out through the open gate and walk into invisible walls before the
place has risen. Each expansion's `RigidBody` needs gating on a `pending` flag
as part of that change.

## Risks worth naming

- **The light pool still wants an art eye, and it has one observation now.** A
  lamp beyond the twelfth-nearest claim keeps its emissive box and its halo
  sprite but stops pooling light on the snow. Both lit places have now been
  photographed — `scripts/perf-shots.mjs` has shots of the Hollow and its oven
  mouth, and of Starfall and its deck — and both read correctly: the oven throws
  warm light across the trodden ground and up the dome, and the star lamps and
  brazier light the platform. Neither has been compared against the reference
  frames in `docs/art-direction/` by somebody with an eye for it, so that is still
  open. If a place turns out to want more than its share, the fix is the budget,
  never mounting a light outside the pool.

  The observation: which claims are lit is decided from the camera's position, and
  only re-decided every 0.2 s of frame time. Put the camera somewhere new with the
  clock stopped and the lit set stays where it was — visible in the screenshot
  harness, and the reason two runs of the same build differ. In play the camera is
  always near the child, so this is a harness artefact rather than a bug, but it
  is worth knowing before anyone measures lighting from a still.
- **`compileAsync` on `WebGPURenderer`.** Needs verifying on both the WebGPU
  path and the WebGL 2 fallback before fix 3 is relied on.
- **Re-measure on real hardware.** Everything above is diagnosed from ratios in
  a software rasteriser. The diagnosis is structural and will hold, but the
  *sizes* of the wins should be confirmed on a mid-range phone before deciding
  how far down the list to go. **Batching the repeats is the case in point**: it
  is a textbook optimisation that measured 2–3× *worse* here, and the reason to
  believe that number is local to SwiftShader rather than true is exactly the
  reason to re-measure everything else.

## The child, and what a close-up costs

She is the one object the camera is always near, so she was rebuilt with a face
that reads, a rig with elbows, knees and ankles in it, and cloth that has a
weave. Her own subtree, counted before and after:

| | before | after |
| --- | --- | --- |
| Meshes | 78 | 133 |
| Unique materials | 33 | 35 |
| Unique geometries | 47 | 10 |
| Shadow casters | 48 | 39 |

Seventy per cent more mesh for two more materials, a fifth of the geometries and
fewer things in the shadow pass. Three things did that, and they are the ones to
keep to when she is next touched:

- **Nine unit shapes, scaled.** Every lump of her is the same unit sphere,
  capsule, band or ring at a different scale. Distinct geometries are a count the
  census asserts, and a model built out of forty hand-sized `sphere(0.145, 12, 8)`
  calls spends forty of them on shapes nothing else will ever ask for.
- **A palette, not a colour per mesh.** Her materials come from `sharedSurfaces`
  like everything else, so five shades of berry dress thirty meshes.
- **Only the big forms cast.** Head, hat, coat, hood, pack, limbs, mittens,
  boots. A fleece cuff inside a boot's own shadow is a draw call for nothing —
  that is the "child's own trim" of fix 6, and it is now done.

What she *did* add is two texture fetches on the surfaces that carry cloth: a
colour map and a normal map, on six materials. Normal maps are the one thing in
the village that buys detail the geometry cannot — a knit stitch is a millimetre
deep — and they are hers alone, because nothing further from the camera would
repay the fetch. If a device ever needs quality steps (fix 9), dropping her
`normalMap` is a cheap early one and costs nothing structural: the maps are built
lazily by `proceduralTextures`, so a build that never asks for one never draws it.

## The census counts the world, not the weather

A census run takes minutes, and the village produces a treasure every few
seconds for the whole of it, so what is lying in the snow when a reading is
taken was a different number every run. It is not a small number either:
**23 treasures measured 173 shadow casters, 124 materials and 81 geometries**
between them — more noise than the ceilings have headroom, and enough to swamp
the signal they exist for.

So `perf-census.mjs` clears `worldMaterials` before every reading, the same way
`perf-shots.mjs` clears them before every still. The counts it prints are the
village and its places, they are the same twice, and the ceilings were re-set
against them: 560 materials against 499, 380 geometries against 328, and 2,380
shadow casters against 2,298 with every place open.

The treasures' cost has not gone anywhere. It is bounded by `worldMaterialCap`
(14, plus 3 a place, so 38 with everything open — about 285 shadow casters at
the measured rate), and trimming it is the largest single item left in fix 6.
