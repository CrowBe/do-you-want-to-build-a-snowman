/**
 * Frame timings and counts for one place-by-place run, printed as a table.
 *
 * Absolute milliseconds here mean nothing on their own — this runs on a software
 * rasteriser, and rasterisation is scaled down to almost nothing so CPU cost is
 * what dominates. Compare a run against another run from the same session.
 *
 *   node scripts/perf-timings.mjs [--start]
 */

import { SEGMENTS, sleep, withPage } from "./perf-probe-harness.mjs";

const PIXEL_RATIO = 0.12;

const installRecorder = (page) =>
  page.evaluate((ratio) => {
    window.__perf.renderer.setPixelRatio(ratio);
    const frames = [];
    let last = performance.now();
    const tick = () => {
      const now = performance.now();
      frames.push(now - last);
      last = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    window.__frames = {
      reset: () => {
        frames.length = 0;
      },
      worst: () => Math.max(0, ...frames),
      median: () => {
        const sorted = [...frames].sort((a, b) => a - b);
        return sorted[Math.floor(sorted.length / 2)] ?? 0;
      },
      count: () => frames.length,
    };
  }, PIXEL_RATIO);

const rows = await withPage(async (page) => {
  await installRecorder(page);
  await sleep(3000);

  const collected = [];
  const sample = async (label) => {
    await page.evaluate(() => window.__frames.reset());
    await sleep(4000);
    const [idle, census] = await page.evaluate(() => [
      { median: window.__frames.median(), worst: window.__frames.worst() },
      window.__perf.census(),
    ]);
    collected.push({ label, idle: idle.median, worstIdle: idle.worst, ...census });
  };

  await sample("village only");

  for (const id of SEGMENTS) {
    await page.evaluate(() => window.__frames.reset());
    await page.evaluate((id) => window.__perf.store.getState().revealVillageSegment(id, "probe"), id);
    await sleep(4000);
    const worstReveal = await page.evaluate(() => window.__frames.worst());
    await sleep(1500);
    await sample(`+ ${id}`);
    collected.at(-1).worstReveal = worstReveal;
  }

  return collected;
}, { viewport: { width: 480, height: 320 } });

const columns = [
  ["state", (row) => row.label],
  ["objects", (row) => row.objects],
  ["meshes", (row) => row.meshes],
  ["instanced", (row) => row.instancedMeshes],
  ["materials", (row) => row.materials],
  ["geometries", (row) => row.geometries],
  ["lights", (row) => row.lights],
  ["casters", (row) => row.shadowCasters],
  ["idle ms", (row) => row.idle.toFixed(0)],
  ["reveal ms", (row) => (row.worstReveal ? row.worstReveal.toFixed(0) : "—")],
];

const widths = columns.map(([head, read]) =>
  Math.max(head.length, ...rows.map((row) => String(read(row)).length)),
);
const line = (cells) => cells.map((cell, index) => String(cell).padEnd(widths[index])).join("  ");

process.stdout.write(`\n${line(columns.map(([head]) => head))}\n`);
process.stdout.write(`${line(widths.map((width) => "-".repeat(width)))}\n`);
for (const row of rows) process.stdout.write(`${line(columns.map(([, read]) => read(row)))}\n`);
process.stdout.write("\n");
