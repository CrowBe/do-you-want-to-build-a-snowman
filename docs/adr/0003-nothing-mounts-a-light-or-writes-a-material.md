# Nothing mounts a light, and nothing writes a material in JSX

Three.js keys shader programs on a hash that includes the *number* of lights in the scene, so mounting one more point light invalidates every material there is and recompiles the lot inside that frame. With nothing sharing materials, opening a new place used to recompile between 1,600 and 2,800 shaders — seconds of frozen frame, and worse with every place opened.

So two rules hold, both enforced by `npm run perf:census` rather than by review: lamps, ovens, braziers and gates **claim** from the fixed pool in `engine/lightPool` and `PointLightPool` lights the claims nearest the camera; and every material and geometry comes from `engine/surfaces`, which hands back the same object for the same description. The village costs 499 materials this way, against 2,794 when each mesh wrote its own.

## Consequences

A material that is *animated* has to be private, because a shared material belongs to every mesh using it — share the material a treasure fades in and every treasure in the world flashes together. The handful of things that animate their own material stay written as JSX for exactly that reason, and each says so where it sits.

This is the rule most likely to be "tidied up" by someone who has not measured it. It is not a style preference.
