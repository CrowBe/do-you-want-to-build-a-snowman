import { describe, expect, it } from "vitest";
import { defineFrameRuntime, frameRuntimes } from "./frameRuntimes";

describe("the frame runtime registry", () => {
  it("resets everything registered, which is the whole reason it exists", () => {
    const reset: string[] = [];
    defineFrameRuntime("first-test-runtime", { reset: () => reset.push("first") });
    defineFrameRuntime("second-test-runtime", { reset: () => reset.push("second") });

    frameRuntimes.resetAll();

    expect(reset).toEqual(["first", "second"]);
  });

  it("hands the runtime straight back, so defining one cannot skip registering it", () => {
    const runtime = defineFrameRuntime("handed-back", { reset: () => {}, value: 7 });
    expect(runtime.value).toBe(7);
    expect(frameRuntimes.names()).toContain("handed-back");
  });
});
