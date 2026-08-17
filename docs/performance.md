# Performance: the reveal stall, and what to do about it

Revealing a new place is the most expensive thing the game does, and it gets
more expensive every time. This is what was measured, what the cause turned out
to be, and the order the fixes are worth doing in.

## How this was measured

A Playwright harness loaded the dev build, exposed the R3F root and the game
store on `window`, and then drove `revealVillageSegment` directly for each of
the five places while recording frame times from inside the render loop and
walking the scene graph for object, material, geometry and light counts.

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

Two things stand out.

**Nothing is shared.** 1,539 meshes carry 1,588 distinct materials and 1,521
distinct geometries. Every `<meshStandardMaterial color="#eef4f9" roughness={1}
/>` written in JSX — and the same snow white is written well over a hundred
times — becomes its own material object with its own shader program.

**Every place adds lights.** Point lights go from 4 in the village to 40 with
everything open: braziers, oven mouths, cocoa pots, lantern posts, trail lamps,
gate lanterns.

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

## The plan

### Phase 1 — stop the stall

**1. Hold the light count constant.** This is the whole ballgame. Mount a fixed
pool of point lights once, at startup, and have places claim from it instead of
mounting their own. The count never changes, so no reveal ever triggers a
scene-wide recompile.

A `lightPool` module in the shape of the existing `trailRuntime`: places call
`claim({ position, color, intensity, distance })` and the pool writes the N
claims nearest the camera into its N real lights each frame, which caps
per-fragment lighting cost as a bonus. A budget of 12–16 covers what is
visible at once; 40 simultaneous point lights was never affordable on a phone
anyway.

*Cheaper interim version, if the pool is too invasive to land first:* mount
every place's point lights at startup with `intensity={0}` and raise the
intensity at reveal. Ugly, keeps 40 lights in the shader, but it costs an hour
and removes the recompile entirely — worth doing on its own if Phase 1.2 is
going to take a while.

**2. Share materials and geometries.** A module-level cache in `segmentKit.tsx`
keyed on the handful of real surfaces — snow, packed snow, timber, dark timber,
stone, ice, lamp glass — plus shared singletons for the repeated primitives.
2,826 materials becomes a few dozen. This shrinks any remaining recompile by
about two orders of magnitude, cuts per-frame GPU state changes, and makes the
fifth reveal cost the same as the first. It pairs naturally with the kit's
existing job of being the one place a shared improvement lands.

**3. Warm the pipelines during the walk.** The friend walks for several seconds
before arriving — free lead time that is currently unused. Mount the expansion
invisible when the walk begins, `await renderer.compileAsync(scene, camera)`,
and flip it visible on arrival. Even with 1 and 2 done, this moves first-draw
cost off the reveal frame entirely.

**4. Stagger the commit.** A place is 270–450 objects arriving in a single React
commit. Mount it in three or four tiers across successive frames — platform,
large props, small props, dressing. `RisingPiece.delay` already staggers the
*animation*; this staggers the *mounting* to match, so no frame ever carries the
whole place.

### Phase 2 — steady-state cost

**5. Instance the repeats.** `SnowPlatform`'s perimeter bank is 30–40
individual spheres per place, each with its own material — roughly 180 across
the five. The little pines, crates, lantern posts, bunting flags and firewood
are all the same story. One `InstancedMesh` per repeated prop per place, the way
`DistantTreeline` and `SnowDrifts` already do it.

**6. Fix the shadow pass.** Two parts. Drop `castShadow` from everything too
small to read as a silhouette — mugs, coals, flags, bunting, path stones, grass
blades, ember and steam sprites; that is most of the 1,896 casters. Then set
`shadowMap.autoUpdate = false` and request a single update when something
structural changes (a place rises, the draft gains a layer). The sun is fixed;
the only genuinely moving casters are the child and the friends, which can take
a cheap blob shadow instead of being a reason to redraw a 2048² map 60 times a
second.

**7. Turn off per-frame work that is not animating anything.** In
`SegmentTrail`, `setColorAt` is called for every plate and every bank on every
frame although the colours never change once chosen — set them once in a layout
effect. `trail.steps.filter(...)` allocates an array every frame for every
trail, forever, including the settled ones, because it sits above the
`finished.current` early return. And a settled trail does not need the frame
loop at all: build it once in a layout effect.

**8. One driver for the rising animation.** Every `RisingPiece` registers its
own `useFrame` — 30–40 per place, around 170 with everything open — and each
calls `Date.now()` per frame. They stop animating but the subscriptions stay
for the rest of the session. A single system ticking a registry, unsubscribing
when the registry empties, removes all of them.

**9. Adaptive quality.** `dpr={[1, 1.85]}` is ambitious for a phone. Measure
frame time over a rolling window and step down dpr, then shadow map size
(2048 → 1024), then snowfall count — 220 flakes have their matrices composed on
the CPU and re-uploaded every frame — on a device that cannot hold the frame
rate. This is the safety net that keeps a weak device playable rather than an
optimisation in itself.

### Phase 3 — keep it fixed

**10. Commit the probe.** The harness that produced this document is about a
hundred lines. As a `perf:census` script it can assert the things that actually
predict the stall and that hold regardless of hardware: unique material count
under a ceiling, **light count identical before and after every reveal**, shadow
casters under a ceiling, objects added per place under a ceiling. Frame times
cannot be asserted in CI; these can.

## Suggested order

| # | Change | Effort | What it buys |
| --- | --- | --- | --- |
| 1 | Constant light count | M | Removes the stall's cause outright |
| 2 | Shared materials/geometries | M | Makes reveal cost flat; helps every frame |
| 3 | Compile during the walk | S | Moves first-draw off the reveal frame |
| 4 | Tiered mounting | S | No single frame carries a whole place |
| 6 | Shadow casters + `autoUpdate` | S | Largest steady-state win |
| 7 | Trail per-frame waste | S | Cheap, contained |
| 5 | Instance the repeats | M | Fewer draws, less memory |
| 8 | One rising driver | S | ~170 frame callbacks removed |
| 9 | Adaptive quality | M | Floor under weak devices |
| 10 | Perf census in CI | S | Stops the regression returning |

Items 1 and 3 alone should account for nearly all of the reveal stall; 6 for
most of the steady-state drift.

## Risks worth naming

- **The light pool changes how places look.** Capping simultaneous point lights
  is a lighting-art decision, not just a technical one. The Hollow is built
  around light coming from the oven mouth, and Starfall around lanterns. Budget
  and falloff need checking against the reference frames in
  `docs/art-direction/`.
- **`compileAsync` on `WebGPURenderer`.** Needs verifying on both the WebGPU
  path and the WebGL 2 fallback before Phase 1.3 is relied on.
- **`shadowMap.autoUpdate = false`** will look wrong if any update trigger is
  missed. It wants an explicit "the world changed" signal rather than being
  sprinkled through components.
- **Re-measure on real hardware.** Everything above is diagnosed from ratios in
  a software rasteriser. The diagnosis is structural and will hold, but the
  *sizes* of the wins should be confirmed on a mid-range phone before deciding
  how far down the list to go.
