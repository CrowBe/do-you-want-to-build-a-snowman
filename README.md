# Snowfolk Village

A small mobile-first winter exploration game built with TypeScript, Vite, React Three Fiber, Three.js WebGPU, Zustand, and Rapier.

Collect treasures, shape a snow friend one layer at a time, and add parts whenever you find them. Each completed friend walks to a village edge and reveals an authored expansion chosen from their personality traits.

```bash
npm install
npm run dev
```

Desktop controls: **WASD / arrow keys** to move, **drag** to orbit the camera, **scroll** to zoom, **Space** to jump, and **E / Enter** to interact. Touch devices get a joystick plus jump and interaction buttons; swipe the village to move the camera.

Run `npm run build` for a production build and `npm run lint` for static checks. See [ARCHITECTURE.md](ARCHITECTURE.md) for the project boundaries and extension points.
