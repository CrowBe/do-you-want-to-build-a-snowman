# AGENTS.md

## What this is

A mobile-first winter exploration game: a child gathers treasures lying around a
village, builds snow friends out of them, and each finished friend walks off and
opens one of eight new places. TypeScript, Vite, React Three Fiber, Three.js
(WebGPU with a WebGL 2 fallback), Zustand. Collision is the harness's own:
static boxes and one walking body, as pure functions in `engine/collision`.

The repository is two halves. `src/engine` is a **harness** — game-agnostic
three.js: stage, shared surfaces, light pool, frame runtimes, chase camera,
input, census. Everything else is **the game** standing on it. A game may import
the harness; the harness may import nothing of a game, and lint enforces it.

## Where to look

| Want | Read |
| --- | --- |
| How it all fits together | [ARCHITECTURE.md](ARCHITECTURE.md) |
| What the words mean (treasure, place, snow friend, loadout, surface, census) | [GLOSSARY.md](GLOSSARY.md) |
| Why the rendering rules exist, and the numbers | [docs/performance.md](docs/performance.md) |
| The visual target | [docs/art-direction/README.md](docs/art-direction/README.md) |
| What a game may import from the harness | [`src/engine/index.ts`](src/engine/index.ts) |
| Gameplay tuning | [`src/game/constants.ts`](src/game/constants.ts) |
| How this village is lit and framed | [`src/rendering/villageStage.ts`](src/rendering/villageStage.ts) |
| Run state | [`src/game/state/gameStore.ts`](src/game/state/gameStore.ts) |
| The places, their walls, gates and routes | [`src/world/village/segmentDefinitions.ts`](src/world/village/segmentDefinitions.ts) |
| Every collectible | [`src/snowpeople/materials/materialDefinitions.ts`](src/snowpeople/materials/materialDefinitions.ts) |
| Adding a material or a place | ARCHITECTURE.md, *Adding a material* / *Adding a village segment* |

## Commands

```bash
npm install
npm run dev            # vite dev server
npm test               # vitest
npm run lint           # eslint, including the harness/game seam
npm run build          # tsc -b && vite build
npm run perf:census    # opens every place in a real browser, asserts scene counts
```

`perf:census` uses the `playwright` dev dependency and a Chromium
(`CHROMIUM_PATH` if yours is elsewhere). The probe scripts render on the
software rasteriser by default; `PERF_GPU=1` uses the machine's own GPU, which
is the only way to see real frame rates or to drive the child in real time. Run it when you touch geometry, materials, lights or shadow casters.

## The five things that will bite you

Measured, not stylistic — details and numbers in
[docs/performance.md](docs/performance.md).

1. **Never mount a light.** Three.js recompiles every material in the scene when
   the light count changes. Claim from `engine/lightPool`.
2. **Never write a material or geometry in JSX.** Take them from
   `engine/surfaces` (`surfaces.standard(...)`, `shapes.box(...)`), which hands
   back the same object for the same description.
3. **Unless it animates.** A shared material belongs to every mesh using it, so
   anything that writes to its own material or geometry keeps it private, as JSX,
   with a note saying why.
4. **Per-frame state does not go in the store.** Declare it with
   `defineFrameRuntime`, let exactly one component own its clock, and read it in
   refs — a store write per frame re-renders the world.
5. **Repeats that move as one go through `RepeatedProp`** as positions, not
   meshes. It draws separate meshes on purpose; instancing measured 2–3× worse on
   the reveal frame.

## Conventions

Tests sit next to the code they cover and lean on pure functions — placement
invariants, identity permutations, joystick response, walk pose, boundary flood
fill. A test that needs both halves of the repository belongs on the game's side.
Docs describe the current state only; keep them that way rather than appending
history.
