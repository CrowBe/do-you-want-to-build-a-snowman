/**
 * Every piece of per-frame state that no saved run owns.
 *
 * A game like this one keeps two kinds of state. One is the run: what has been
 * collected, what has been built, which places are open — it changes on player
 * actions, components subscribe to it, and a persistence adapter would read it.
 * The other changes sixty times a second, nothing outside the frame loop
 * observes it, and putting it in the store would re-render the world every
 * frame. That second kind is a **frame runtime**: a plain module holding mutable
 * values, with exactly one component owning its clock.
 *
 * There were five of them here and no shared interface between them, so the
 * only thing that knew the whole set was a hand-written list inside the store's
 * reset — which named two. The other three survived a reset: treasures still in
 * flight, trail progress, the pieces of a place still rising. Starting a new run
 * inherited them.
 *
 * So the shape of a runtime is now the interface: `defineFrameRuntime` hands the
 * runtime back and registers its reset at the same time, which makes forgetting
 * one impossible rather than unlikely. `resetAll` is what a new run calls.
 *
 * ```ts
 * export const trailRuntime = defineFrameRuntime("trail", {
 *   advance(id: string, walked: number) { ... },
 *   reset() { progress.clear(); },
 * });
 * ```
 *
 * The registry deliberately knows nothing else about a runtime. It does not
 * advance them — a runtime is advanced by whichever component owns its clock,
 * because the order and the source of `delta` are that component's business,
 * not a scheduler's.
 */

/** The one thing every frame runtime has to be able to do. */
export interface FrameRuntime {
  reset(): void;
}

interface Registered {
  name: string;
  runtime: FrameRuntime;
}

const registered: Registered[] = [];

/**
 * Registers a frame runtime and hands it straight back, so the definition and
 * the registration cannot come apart.
 *
 * `name` is for the census and for failures, not for lookup: a runtime is used
 * through the binding it is exported as, never fetched from here by string.
 */
export function defineFrameRuntime<T extends FrameRuntime>(name: string, runtime: T): T {
  registered.push({ name, runtime });
  return runtime;
}

export const frameRuntimes = {
  /** Every frame runtime back to how it starts a run. */
  resetAll() {
    for (const entry of registered) entry.runtime.reset();
  },

  /** What is registered, for the census and for the registry's own test. */
  names(): readonly string[] {
    return registered.map((entry) => entry.name);
  },
};
