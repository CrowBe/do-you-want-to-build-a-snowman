# Snowfolk Village

A small mobile-first winter exploration game built with TypeScript, Vite, React Three Fiber, Three.js WebGPU, Zustand, and Rapier.

Collect treasures, shape a snow friend one layer at a time, and add parts whenever you find them. Each completed friend walks to a village edge and reveals an authored expansion chosen from their personality traits.

```bash
npm install
npm run dev
```

Treasures gather themselves: walk within arm's reach and the thing lifts out of the snow into your hands. Anything you can see, you can also **tap or click** — the child walks over and picks it up. The action button is only ever for the build circle.

Desktop controls: **WASD / arrow keys** to move, **drag** to orbit the camera, **scroll** to zoom, **Space** to jump, **click** a treasure to fetch it, and **E / Enter** to build. On touch, the left of the screen is a joystick that appears under your thumb wherever you put it, **swipe** the village to look around, **pinch** to zoom, and the camera falls in behind you while you walk so one thumb is enough.

Run `npm run build` for a production build and `npm run lint` for static checks. `npm run perf:census` opens every place in a real browser and checks the counts that predict a stall — it needs `playwright` and a Chromium, and takes `CHROMIUM_PATH` if yours is somewhere unusual. See [ARCHITECTURE.md](ARCHITECTURE.md) for the project boundaries and extension points.
