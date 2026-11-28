# Performance

Revealing a new place is the most expensive thing this game does, and everything
here exists to keep that one frame bounded. This is the current state: the rules
the world is built to, the counts the census holds them to, how to measure, and
what is known to be still outstanding.

## The rules, and the measurements behind them

**Nothing mounts a light.** Three.js keys shader programs on a hash that includes
the *number* of lights of each type, so changing that count invalidates every
material in the scene and recompiles the lot inside that frame. Isolated
directly against a quiet frame, with everything open:

| Change made to the live scene | Frame cost |
| --- | --- |
| Add 30 meshes, each with a fresh geometry and material | no measurable change |
| Add 1 point light | 2,608 ms |
| Add 1 point light, with every place open | 14,061 ms |

Geometry is close to free. Lights cost, and they cost in proportion to how many
materials exist. So lamps, ovens, braziers and gates **claim** from the fixed
pool in [`src/engine/lightPool.ts`](../src/engine/lightPool.ts), and
[`PointLightPool`](../src/engine/PointLightPool.tsx) keeps `pointLightBudget`
real lights alive from the first frame to the last, handing them to the claims
nearest the camera and fading rather than blinking as the child walks away.
Claims grow from 4 to 38 as the world opens; the light count does not move. The
budget is 12: 8 and 12 measured within noise of each other, 12 leaves headroom
for a busy square, and 16 was measurably worse and bought nothing. If a place
wants more light, the fix is the budget — never a light outside the pool.

**Nothing writes a material or a geometry in JSX.**
[`surfaces.ts`](../src/engine/surfaces.ts) hands back the same material for the
same description and the same geometry for the same arguments, and the village,
the segment kit, the treasures, the snow friends and the child are all built out
of it. Written per-mesh, the eight-place world costs 2,794 materials and 2,673
geometries; shared, it costs 499 and 328. Nothing is recoloured to get there —
only parameter sets that are already identical collapse, which is why the count
lands in the hundreds rather than a few dozen: the snow whites in the village are
a dozen slightly different whites, and unifying them is an art decision, not a
refactor.

**A material that is animated has to be private.** A shared material belongs to
every mesh using it, so writing to one writes to all of them. The handful of
things that animate their own material stay written as JSX and say so where they
sit: the treasures' scuff and glow ring, the rising pieces' puff rings, the
chimney, oven and cocoa smoke, and the aurora's ribbons. `DetailGround` keeps its
own plane geometry for the same reason — it displaces its own vertices.

**A repeat that moves as one is described as data, and drawn as separate
meshes.** [`RepeatedProp`](../src/engine/RepeatedProp.tsx) covers the platforms'
perimeter banks (40–55 overlapping mounds each, around 250 across the places),
the outer snowfield's 70 mounds, the bunting strings, the pines' tiers and
snow clumps, the build circle's kerb, the fence posts, the jetty and deck planks,
the fishing hut's stilts and nets, and the woodpiles. Batching those into
`InstancedMesh` is the obvious implementation and measures worse on the frame that
matters:

| | Instanced meshes, village → all places | Meshes | Glade reveal | Starfall reveal | Idle |
| --- | --- | --- | --- | --- | --- |
| Every repeat instanced | 64 → 116 | 1,815 | 10,909 ms | 5,331 ms | 521 ms |
| Only repeats of 12 or more | 13 → 29 | 2,272 | 3,771 ms | 4,399 ms | 516 ms |
| **None batched (shipped)** | 8 → 18 | 2,682 | **3,182 ms** | **3,393 ms** | **521 ms** |

The cost tracks the *number* of instanced meshes rather than how many repeats
they hold — each carries a one-off cost the first time it is drawn, and a reveal
is precisely the frame where a place's worth of them are first drawn. Idle came
out the same across all three, within noise. `STRATEGY` in `RepeatedProp` is one
word in one file and turns batching back on everywhere, so re-testing costs
nothing; see *Known limits* for when it is worth doing. Repeats that animate
separately can never be batched and are left as separate meshes with a note
saying why: the crates in a place each rise on their own delay, and each of a
brazier's embers flies its own path.

**One driver for the rising animation.**
[`risingRuntime.ts`](../src/world/village/risingRuntime.ts) holds the pieces still
pushing up out of the snow and `RisingPieces` ticks them, so a place costs one
frame callback rather than the 30–40 it has pieces, and the clock is read once a
frame rather than once per piece. A piece drops out of the registry when it lands.

**Only things that cast a readable shadow are in the shadow pass.** Path stones,
grass blades, bunting flags, crate slats, the platforms' perimeter banks, the
snow caps that sit directly on the thing beneath them, and the child's own trim
are all out of it.

**The horizon is three meshes.** The mountains are three unlit rings of
noise-profiled ridgeline with the snow in their vertex colours, built once in
`Atmosphere`. They replaced 116 lit cones, which shaded into fans of bands at
that distance.

**Bloom is in the pipeline, not in the scene.** `StageProfile.post` routes the
frame through a `RenderPipeline`: a scene pass, bloom over anything brighter
than the threshold in linear light, a vignette, tone mapping, then FXAA. The
scene pass is deliberately not multisampled: with every place open on an Iris
Xe, 4× MSAA measured 34.8 fps against about 40 without, and FXAA's cost was
inside run-to-run noise (real GPU via `PERF_GPU=1`, vsync-quantised, so read
it as a direction rather than a size). It is what makes windows and lamps glow without a light or a
sprite each. Still-capture scripts draw through it with
`scene.userData.drawFrame()`, since stepping the loop would let the chase
camera redraw first.

## What the census asserts

`npm run perf:census` opens every place in a real browser and fails if the light
count moves, if a place adds more than 500 objects in one commit, or if
materials, geometries or shadow casters drift past their ceilings.
[`census.ts`](../src/engine/census.ts) is its dev-only, read-only half.

| | Ceiling | Reading with every place open |
| --- | --- | --- |
| Distinct materials | 560 | 495 |
| Distinct geometries | 380 | 328 |
| Shadow casters | 2,160 | 2,076 |
| Lights | must not change | 17, village and full world alike |

The ceilings are deliberately tight. The mistake they exist to catch is somebody
writing `<meshStandardMaterial color="#eef4f9" roughness={1} />` in JSX again, and
a loose ceiling would let a hundred of them back in before it noticed. Each new
place is largely the shared kit, so what it adds is mostly its own colours —
around 30 materials and 300 shadow casters.

The census counts the world, not the weather: the village produces a treasure
every few seconds and a run takes minutes, so `perf-census.mjs` clears
`worldMaterials` before every reading (23 treasures measured 173 shadow casters,
124 materials and 81 geometries between them — more noise than the ceilings have
headroom). The treasures' cost is still real; it is bounded by
`MATERIAL_WORLD_CAP` plus its per-place allowance, 38 with everything open.

## Measuring by hand

The intro card is in the first chunk (about 60 KB gzipped) and everything that
needs three.js is in `GameShell`, fetched as soon as the page runs, so the card
paints while the rest downloads.


Two scripts alongside the census cover what a ceiling cannot assert:

- `node scripts/perf-timings.mjs` prints frame times and counts for one
  place-by-place run.
- `node scripts/perf-shots.mjs <dir>` takes a matched set of stills. The
  animation clock is frozen at a fixed reading and the frame loop stepped once by
  hand, the camera is placed directly because `ChaseCamera` otherwise puts it back
  every frame, and treasures and finished friends are cleared because they spawn
  from a shuffled bag and stand wherever their walk ended. **Diff a run against a
  second run of the same build before reading anything into a before/after
  diff** — the pooled lights' slot assignment and the child's accumulated stride
  still differ between runs, and on the busiest shot that noise alone is 29% of
  the pixels.

Both need `playwright` and a Chromium; set `CHROMIUM_PATH` if yours is somewhere
unusual.

**Every millisecond in this document comes from a software rasteriser** (headless
Chromium on SwiftShader), where shader compilation is far slower than on real
hardware and rasterisation is scaled down to near nothing so CPU costs dominate.
Treat every timing as a *ratio between measurements taken in the same session*,
never as a frame budget. The structural counts are hardware-independent and are
the part worth acting on.

## What a close-up costs

The child is the one object the camera is always near, so she carries detail
nothing else does: 133 meshes, 35 materials, 10 geometries, 39 shadow casters.
Three things keep that affordable, and they are the ones to hold to when she is
next touched.

- **Nine unit shapes, scaled.** Every lump of her is the same unit sphere,
  capsule, band or ring at a different scale. Distinct geometries are a count the
  census asserts.
- **A palette, not a colour per mesh.** Her materials come from
  `engine/surfaces` like everything else, so five shades of berry dress thirty
  meshes.
- **Only the big forms cast.** Head, hat, coat, hood, pack, limbs, mittens,
  boots.

She is also the only textured thing in the village: a colour map and a normal map
on the six materials that carry cloth. A knit stitch is a millimetre deep and
normal maps are the one thing here that buys detail the geometry cannot, but
nothing further from the camera would repay the fetch. The maps are built lazily
by `proceduralTextures`, so dropping her `normalMap` is a cheap first quality step
and costs nothing structural.

## Known limits

- **The reveal frame is no longer shader compilation.** A place brings only 44 to
  61 genuinely new materials, and a reveal still costs 2.4–3.5 s on the software
  rasteriser. What is left is the React commit that mounts 280 to 370 objects and
  the cost of drawing each of them for the first time. The lead time to spend it
  in is the several seconds the friend spends walking: mount the expansion
  invisible when the walk begins, `compileAsync`, stagger the commit across a few
  frames, and flip it visible on arrival. The hazard to know about is that the
  colliders **must not** mount early, or the child can follow the friend through
  the open gate and walk into invisible walls before the place has risen; each
  expansion's `RigidBody` needs gating on a pending flag. `compileAsync` also
  needs verifying on both the WebGPU path and the WebGL 2 fallback.
- **Instancing is worth re-testing on real hardware, and after the above.** The
  result that rules it out is very likely a SwiftShader artefact — the draw calls
  a batch saves are nearly free there and pipeline and buffer creation is not,
  the opposite of a real GPU. A place that mounts during the walk also pays the
  first-draw cost off the reveal frame entirely, which changes the trade
  completely.
- **`shadowMap.autoUpdate` is still on**, so over 2,100 casters are redrawn every
  frame into a 2048² map that the fixed sun barely changes. Turning it off is
  blocked rather than merely unstarted: the child and the friends move constantly,
  so they need taking out of the pass and giving a cheap blob shadow first, which
  is a visual change someone should look at. The remaining caster trim — the
  treasures, the mugs and coals in the Hollow, the small stones — is the largest
  piece left.
- **Adaptive quality covers resolution only.** `AdaptiveResolution` in `Stage`
  starts at the profile's `dpr` ceiling (capped at the screen's own ratio) and
  steps down by 0.25 towards the floor while smoothed frames run past 1/48 s,
  climbing back after six calm seconds. The next rungs, shadow map size
  (2048 → 1024) and snowfall count, are not wired to it yet.
- **Nothing here has been measured on real hardware.** The diagnosis is
  structural and will hold; the *sizes* of the wins should be confirmed on a
  mid-range phone before deciding how far down this list to go.
- **The light pool wants an art eye.** A lamp beyond the twelfth-nearest claim
  keeps its emissive box and its halo sprite but stops pooling light on the snow.
  Both lit places photograph correctly — the oven throws warm light across the
  trodden ground and up the dome, and the star lamps and brazier light the
  platform — but neither has been compared against the reference frames in
  [art-direction](art-direction/README.md) by somebody with an eye for it. Note
  that which claims are lit is decided from the camera's position and only
  re-decided every 0.2 s of frame time, so a still taken with the clock stopped
  shows the lit set from wherever the camera was before: a harness artefact, not a
  bug, but worth knowing before measuring lighting from a screenshot.
