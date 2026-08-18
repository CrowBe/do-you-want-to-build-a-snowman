/**
 * Performance census: opens every place in a real browser and checks the
 * structural things that predict a stall.
 *
 * The one that matters is the light count. Three.js keys shader programs on it,
 * so a scene that gains a light recompiles every material it owns — which, with
 * no materials shared, once meant seconds of frozen frame per reveal. Every
 * lamp claims from a fixed pool now, and this asserts that the pool stays
 * fixed. Frame times are not asserted: they say more about the machine running
 * them than about the game. Counts do not.
 *
 *   node scripts/perf-census.mjs            # against an already-running dev server
 *   node scripts/perf-census.mjs --start    # start and stop one itself
 *
 * Needs `playwright` and a Chromium; set CHROMIUM_PATH if it is not on the
 * default Playwright search path.
 */

import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

const SEGMENTS = [
  "woodland-glade",
  "frostfair-market",
  "mistlight-harbour",
  "emberlight-hollow",
  "starfall-overlook",
  "snowdrop-orchard",
  "candlewick-workshop",
  "sugarloaf-slopes",
];

/** Ceilings, not targets. Passing means nothing has regressed, not that it is fast. */
const BUDGETS = {
  /**
   * Distinct materials with every place open, treasures excluded (see
   * `readCensus`). Each one is its own shader.
   *
   * The whole world costs 499 of these now that it is built out of
   * `sharedSurfaces` — it was 2,794, one per mesh. This ceiling is deliberately
   * close to that: the failure it exists to catch is somebody writing
   * `<meshStandardMaterial color="#eef4f9" roughness={1} />` in JSX again, and a
   * loose ceiling would let a hundred of them back in before it noticed.
   */
  materials: 560,
  /**
   * Distinct geometries, for the same reason — 328 against this ceiling. No
   * shader hangs off a geometry, so duplicating one costs less than duplicating
   * a material, but it is the same mistake and it shows up here first.
   */
  geometries: 380,
  /**
   * Things re-rendered into the shadow map every frame, instances counted
   * individually. A ceiling to stop it drifting back up, not a target: the trim
   * of props too small to cast a readable shadow is only part done.
   *
   * It was 2,200 when the world was five places, and the eight-place world
   * costs 2,298 with the snow bare — about 300 a place, down from nearly 400.
   * The ceiling moves with the world rather than with the appetite.
   */
  shadowCasters: 2380,
  /** Objects one place is allowed to add in a single React commit. */
  objectsPerPlace: 500,
};

const URL = process.env.PERF_URL ?? "http://localhost:5173/";
const startServer = process.argv.includes("--start");

const { chromium } = await import("playwright");

let server;
if (startServer) {
  server = spawn("npm", ["run", "dev"], { stdio: "ignore", detached: true });
  await sleep(5000);
}

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

const failures = [];
const note = (line) => process.stdout.write(`${line}\n`);

try {
  const page = await browser.newPage({ viewport: { width: 480, height: 320 } });
  page.on("pageerror", (error) => failures.push(`page threw: ${String(error).slice(0, 200)}`));

  await page.goto(URL, { waitUntil: "load" });
  await page.waitForFunction(() => window.__perf, null, { timeout: 90000 });
  // Rasterise as little as possible: this measures structure, not pixels.
  await page.evaluate(() => window.__perf.census());
  await sleep(3000);

  /**
   * Count the world, not the weather.
   *
   * A run takes minutes, and the village produces a treasure every few seconds
   * for the whole of it — so whatever is lying in the snow when a reading is
   * taken is a different number every time. Measured: 23 treasures were 173
   * shadow casters, 124 materials and 81 geometries between them, which is more
   * noise than the ceilings have headroom, and swamps the signal they exist for
   * (somebody writing a material in JSX again). They are cleared before every
   * reading for the same reason `perf-shots.mjs` clears them: what is asserted
   * here has to be the same twice.
   *
   * Their cost is real and it is bounded — `worldMaterialCap` is what bounds
   * it — and it is written down in docs/performance.md rather than measured
   * here, because it cannot be measured here repeatably.
   */
  const readCensus = async () => {
    await page.evaluate(() => window.__perf.store.setState({ worldMaterials: [] }));
    await sleep(700);
    return page.evaluate(() => window.__perf.census());
  };

  const baseline = await readCensus();
  note("\nVillage only");
  note(`  ${format(baseline)}`);

  let previous = baseline;
  for (const id of SEGMENTS) {
    await page.evaluate((id) => window.__perf.store.getState().revealVillageSegment(id, "census"), id);
    await sleep(3000);
    const after = await readCensus();

    note(`\n+ ${id}`);
    note(`  ${format(after)}`);
    note(`  added ${after.objects - previous.objects} objects, ${after.materials - previous.materials} materials, ${after.lights - previous.lights} lights`);

    if (after.lights !== previous.lights) {
      failures.push(
        `${id} changed the light count (${previous.lights} -> ${after.lights}). ` +
          "Every material in the scene recompiles when that happens: claim from the light pool instead of mounting a light.",
      );
    }
    const added = after.objects - previous.objects;
    if (added > BUDGETS.objectsPerPlace) {
      failures.push(`${id} added ${added} objects in one commit, over the budget of ${BUDGETS.objectsPerPlace}.`);
    }
    previous = after;
  }

  note("");
  if (previous.materials > BUDGETS.materials) {
    failures.push(
      `${previous.materials} distinct materials, over the budget of ${BUDGETS.materials}. ` +
        "Take the surface from `surfaces` in src/rendering/sharedSurfaces.ts instead of writing a material in JSX.",
    );
  }
  if (previous.geometries > BUDGETS.geometries) {
    failures.push(
      `${previous.geometries} distinct geometries, over the budget of ${BUDGETS.geometries}. ` +
        "Take the shape from `shapes` in src/rendering/sharedSurfaces.ts instead of writing a geometry in JSX.",
    );
  }
  if (previous.shadowCasters > BUDGETS.shadowCasters) {
    failures.push(`${previous.shadowCasters} shadow casters, over the budget of ${BUDGETS.shadowCasters}.`);
  }
} finally {
  await browser.close();
  if (server) process.kill(-server.pid);
}

function format(census) {
  return [
    `objects ${census.objects}`,
    `meshes ${census.meshes}`,
    `materials ${census.materials}`,
    `geometries ${census.geometries}`,
    `lights ${census.lights}`,
    `claims ${census.lightClaims}`,
    `shadow casters ${census.shadowCasters}`,
  ].join(" · ");
}

if (failures.length) {
  note("FAILED");
  for (const failure of failures) note(`  · ${failure}`);
  process.exit(1);
}
note("Census passed: the light count held still and every budget was met.");
