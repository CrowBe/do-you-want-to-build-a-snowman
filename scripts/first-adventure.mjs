/** Run against the dev server. Only read the probe, so all progress comes from taps. */
import assert from "node:assert/strict";
import { withPage } from "./perf-probe-harness.mjs";

await withPage(
  async (page) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
    page.setDefaultTimeout(90000);
    await tap("Find the carrot!");
    await tap("Let’s build!");
    for (let pat = 0; pat < 3; pat++) await tap("Pat snow");
    for (const name of ["Garden Carrot", "Sturdy Branch", "Sturdy Branch", "Berry Wool Hat", "Sunny Scarf"]) {
      await tap(name);
    }
    await tap("Wake up");
    await tap("Follow me!");
    // A friend can open the gate even when the child's walk failed.
    await page.waitForFunction(() => window.__perf.scene.getObjectByName("player").position.z > 15.8);
    await tap("Let’s skate!");
    await tap("Spin!");
    await page.setViewportSize({ width: 800, height: 390 });
    await tap("Leave the pond");
    await tap("Let’s build!");
    await tap("Pat snow");
    await page.reload();
    await tap("Play");
    const saved = await page.evaluate(() => {
      const { snowDraft, snowPeople, revealedSegments, skated } = window.__perf.store.getState();
      return [snowDraft.snowLayers, snowPeople[0].loadout, revealedSegments[0].id, skated];
    });
    assert.deepEqual(saved, [
      1,
      { nose: "carrot", leftArm: "branch", rightArm: "branch", headwear: "woolHat", accessory: "scarf" },
      "woodland-glade",
      true,
    ]);
    assert.deepEqual(errors, []);
    console.log("First adventure passed, including the return walk and reload.");
  },
  { viewport: { width: 390, height: 800 }, touch: true, start: process.argv.includes("--start") },
);
