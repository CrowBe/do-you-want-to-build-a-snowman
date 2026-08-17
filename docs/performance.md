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

**Per-frame waste in the trail (fix 7).** Instance colours are written once in a
layout effect instead of being re-uploaded every frame, and the frame callback
leaves before doing any work once a path is finished — which is immediately, for
every trail behind an already-open place.

**Part of the shadow trim (fix 6).** Path stones, grass blades, bunting flags,
crate slats and the snow caps that sit directly on the thing beneath them are
out of the shadow pass: around 270 fewer things drawn into the shadow map every
frame.

**The census (fix 10).** `npm run perf:census` opens every place in a real
browser and fails if the light count moves, if a place adds too many objects in
one commit, or if materials or shadow casters drift past their ceilings.
[`perfProbe.ts`](../src/rendering/perfProbe.ts) is its dev-only, read-only half.

## What is still outstanding

The reveal frame is now around 2 s in the software rasteriser, and what is left
of it is first-time shader compilation for the 190–330 genuinely new materials
each place brings, plus the React commit that mounts them. Fixes 2, 3 and 4 are
what address that, and they are the next thing worth doing.

### Phase 1 — the rest of the reveal frame

**2. Share materials and geometries.** A module-level cache in `segmentKit.tsx`
keyed on the handful of real surfaces — snow, packed snow, timber, dark timber,
stone, ice, lamp glass — plus shared singletons for the repeated primitives.
2,826 materials becomes a few dozen. Most of the reveal frame that survives the
light pool is first-time compilation of those materials, so this is the fix that
takes the rest of it — and it cuts per-frame GPU state changes on every frame
besides. It pairs naturally with the kit's existing job of being the one place a
shared improvement lands.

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

**6. Finish the shadow pass.** The caster trim is part done and worth
continuing: the treasures, the mugs and coals in the Hollow, the small stones and
the child's own trim are still in the pass, and with instances counted properly
there are 2,130 things drawn into the shadow map every frame.

The other half — `shadowMap.autoUpdate = false`, with an explicit update when the
world changes — is **blocked, not merely unstarted.** The sun is fixed, but the
child moves constantly, so a static shadow map needs her (and the friends) taken
out of the pass and given a cheap blob shadow first. That is a visual change
someone should look at, not a switch to flip.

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

## Where each fix stands

| # | Change | Effort | State |
| --- | --- | --- | --- |
| 1 | Constant light count | M | **Done** — the stall no longer escalates |
| 7 | Trail per-frame waste | S | **Done** |
| 10 | Perf census | S | **Done** — `npm run perf:census` |
| 6 | Shadow casters | S | **Part done**; `autoUpdate` half blocked on blob shadows |
| 2 | Shared materials/geometries | M | Next: takes the rest of the reveal frame |
| 3 | Compile during the walk | S | Next: needs the early-mount plumbing below |
| 4 | Tiered mounting | S | Falls out of 3 nearly for free |
| 5 | Instance the repeats | M | Fewer draws, less memory |
| 8 | One rising driver | S | ~170 frame callbacks removed |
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

- **The light pool changed how places are lit, and that wants an art eye.** A
  lamp beyond the twelfth-nearest claim keeps its emissive box and its halo
  sprite but stops pooling light on the snow. In the village and along a trail
  this reads correctly — the lamps near the child light the ground, the far ones
  glow. Nobody has yet stood inside the Hollow, which is built around light
  coming from the oven mouth, or on Starfall, which is built around lanterns, and
  compared them against the reference frames in `docs/art-direction/`. If a place
  turns out to want more than its share, the fix is the budget, never mounting a
  light outside the pool.
- **`compileAsync` on `WebGPURenderer`.** Needs verifying on both the WebGPU
  path and the WebGL 2 fallback before fix 3 is relied on.
- **Re-measure on real hardware.** Everything above is diagnosed from ratios in
  a software rasteriser. The diagnosis is structural and will hold, but the
  *sizes* of the wins should be confirmed on a mid-range phone before deciding
  how far down the list to go.
