# Snowfolk Village

A small mobile-first winter exploration game built with TypeScript, Vite, React Three Fiber, Three.js WebGPU and Zustand.

Collect treasures, shape a snow friend one layer at a time, and add parts whenever you find them. Every combination of parts is a different friend — their name, their title and the way they were rolled all come from what you built them out of — and each finished one walks off to open one of eight authored places, chosen by the traits their parts carry.

The village keeps producing treasures while you play, so running out of arms is a wait rather than a dead end. Decorations are the rare ones, and mostly they are somewhere you have not been yet.

```bash
npm install
npm run dev
```

Treasures gather themselves: walk within arm's reach and the thing lifts out of the snow into your hands. Anything you can see, you can also **tap or click** — the child walks over and picks it up. The action button is only ever for the build circle.

Desktop controls: **WASD / arrow keys** to move, **drag** to orbit the camera, **scroll** to zoom, **Space** to jump, **click** a treasure to fetch it, and **E / Enter** to build. On touch, the left of the screen is a joystick that appears under your thumb wherever you put it, **swipe** the village to look around, **pinch** to zoom, and the camera falls in behind you while you walk so one thumb is enough.

Run `npm run build` for a production build, `npm test` for the unit tests, and `npm run lint` for static checks. `npm run perf:census` opens every place in a real browser and checks the counts that predict a stall — it uses the `playwright` dev dependency and a Chromium, and takes `CHROMIUM_PATH` if yours is somewhere unusual.

The repository is two halves: `src/engine` is a game-agnostic three.js harness — stages, shared surfaces, a fixed light pool, per-frame runtimes, a chase camera, normalised input, a scene census — and everything else is this village standing on it. A game may import the harness; the harness may import nothing of a game, and lint enforces it. See [ARCHITECTURE.md](ARCHITECTURE.md) for how the two fit together, [GLOSSARY.md](GLOSSARY.md) for the vocabulary, and [docs/performance.md](docs/performance.md) for the rendering rules and the measurements behind them. [AGENTS.md](AGENTS.md) is the short map for anyone — human or agent — arriving cold.
