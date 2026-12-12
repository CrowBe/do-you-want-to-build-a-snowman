# Snowfolk Village

A small mobile-first winter exploration game built with TypeScript, Vite, React Three Fiber, Three.js WebGPU and Zustand.

Meet Pip, tap the carrot and visit the snow circle. Three pats make a snow friend. Tap treasures to dress them, then tap the heart whenever you're ready. The first friend leads you to the skating pond in Whispering Glade. Tap the skate to join them, tap the ice to spin together and use the snow friend button to return to the circle.

The next friends open paths to the other seven places based on their treasures. The village keeps producing treasures while you play. The browser saves your village, friends, treasures and unfinished creation on this device when local storage is available. Returning starts you in the village square.

```bash
npm install
npm run dev
```

Tap the snow to walk, a treasure to fetch it, Pip or a friend to play, or a picture button for the next activity. Walking close to a treasure also picks it up. The speaker button toggles sound, including short spoken prompts where a local English voice is available.

Desktop controls include **WASD / arrow keys** to move, **drag** to orbit the camera, **scroll** to zoom, **Space** to jump and **E / Enter** at the build circle.

Run `npm run build` for a production build, `npm test` for the unit tests, and `npm run lint` for static checks. `npm run perf:census` opens every place in a real browser and checks the counts that predict a stall — it uses the `playwright` dev dependency and a Chromium, and takes `CHROMIUM_PATH` if yours is somewhere unusual.

With the dev server running, `PERF_GPU=1 node scripts/first-adventure.mjs` checks the opening adventure in Chromium using touch input. It verifies that the child follows the friend to the glade, skates, returns to the workshop and keeps a new draft after a reload. It accepts the same `CHROMIUM_PATH` and `PERF_URL` as the census.

The repository is two halves: `src/engine` is a game-agnostic three.js harness — stages, shared surfaces, a fixed light pool, per-frame runtimes, a chase camera, normalised input, a scene census — and everything else is this village standing on it. A game may import the harness; the harness may import nothing of a game, and lint enforces it. See [ARCHITECTURE.md](ARCHITECTURE.md) for how the two fit together, [GLOSSARY.md](GLOSSARY.md) for the vocabulary, and [docs/performance.md](docs/performance.md) for the rendering rules and the measurements behind them. [AGENTS.md](AGENTS.md) is the short map for anyone — human or agent — arriving cold.
