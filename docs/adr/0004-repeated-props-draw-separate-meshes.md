# A repeated prop draws separate meshes, not an InstancedMesh

`RepeatedProp` describes a prop that repeats and moves as one — a platform's perimeter bank, a bunting string, a woodpile, the distant ridges — as a list of positions rather than a list of meshes. Batching those repeats into an `InstancedMesh` is the obvious implementation and measured **2–3× worse on the reveal frame**, which is the frame that matters here: a place opening is where this project spends its worst millisecond.

The interface hides the decision, so it can be revisited without touching a caller. The measurements, and what would change the answer, are in the module's doc comment and in `docs/performance.md`.
