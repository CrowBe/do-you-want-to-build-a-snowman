# Frame runtimes register themselves

Per-frame state that no saved run owns — the child's live position, treasures in flight, spawn pressure, trail progress, pieces still rising — stays out of the game store, because it changes sixty times a second and putting it in the store would re-render the world every frame. There were five such modules and no shared interface, so the only thing that knew the whole set was a hand-written list inside `resetGame`, which named two of them. Starting a new run inherited the other three.

`defineFrameRuntime` now hands a runtime back and registers its reset in the same call, so a runtime that exists is a runtime that resets. `frameRuntimes.resetAll()` is what a new run calls.

## Consequences

The registry deliberately does not advance runtimes. Which component owns a runtime's clock, and where its `delta` comes from, is that component's business — a scheduler here would take an ordering decision that belongs at the call site.
