# The harness and the game are separated by a lint rule

This repository is being shaped so the game-agnostic half can be lifted out as an opinionated three.js game-building harness. That half is `src/engine`, and the rule is one-directional: a game may import the harness, the harness may import nothing of a game. It is enforced by `no-restricted-imports` in `eslint.config.js` rather than left as a convention, because it *was* a convention and three modules had already crossed it — the framing maths imported the village's camera numbers, the light pool imported its budget, and the census probe imported the game's store.

Where the harness needs a number it takes it as an argument (`StageProfile`, `CameraProfile`, a light budget); where it needs a value it takes a handle (`ChaseTarget`, the census's exposed store). `src/engine/index.ts` is the whole of the surface a game may use.

## Consequences

A test that needs both halves belongs on the game's side — the frame-runtime registry is tested in `src/engine` against runtimes of its own, and the village's five are checked in `src/game/systems/frameRuntimes.test.ts`.
