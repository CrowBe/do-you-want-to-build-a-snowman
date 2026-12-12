/**
 * Shared browser plumbing for the ad-hoc performance and screenshot runs.
 *
 * Not part of `npm run perf:census` — that script asserts counts and stands on
 * its own. This is the manual half: it opens the dev build, drives reveals, and
 * gives a run either frame timings or a matched pair of screenshots.
 */

import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

export const SEGMENTS = [
  "woodland-glade",
  "frostfair-market",
  "mistlight-harbour",
  "emberlight-hollow",
  "starfall-overlook",
  "snowdrop-orchard",
  "candlewick-workshop",
  "sugarloaf-slopes",
];

const URL = process.env.PERF_URL ?? "http://localhost:5173/";

export async function withPage(run, { viewport = { width: 960, height: 600 }, start = false, touch = false } = {}) {
  const { chromium } = await import("playwright");

  let server;
  if (start) {
    server = spawn("npm", ["run", "dev"], { stdio: "ignore", detached: true });
    await sleep(6000);
  }

  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    // The software rasteriser by default, so counts and ratios are comparable
    // between machines. PERF_GPU=1 uses the machine's own GPU through Vulkan
    // instead — real frame rates, and the WebGPU path rather than the fallback.
    args: process.env.PERF_GPU
      ? ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=vulkan", "--enable-features=Vulkan,WebGPU", "--enable-unsafe-webgpu"]
      : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });

  try {
    const page = await browser.newPage({ viewport, hasTouch: touch, isMobile: touch });
    page.on("pageerror", (error) => console.error(`page threw: ${String(error).slice(0, 300)}`));
    page.on("console", (message) => {
      if (message.type() === "error") console.error(`console: ${message.text().slice(0, 300)}`);
    });
    await page.goto(URL, { waitUntil: "load" });
    await page.waitForFunction(() => window.__perf, null, { timeout: 120000 });
    // The intro overlay covers the whole canvas, so a screenshot run has to get
    // past it. Waited for rather than best-effort clicked: a run that silently
    // failed to dismiss it photographs the overlay instead of the village, and
    // every comparison it feeds is then meaningless.
    await page.locator(".intro-start").click({ timeout: 60000 });
    await page.locator(".intro-overlay").waitFor({ state: "detached", timeout: 30000 });
    await sleep(2500);
    return await run(page);
  } finally {
    await browser.close();
    if (server) process.kill(-server.pid);
  }
}

/** Reveal every place and let the rising animation finish. */
export async function openEverything(page, settle = 3500) {
  for (const id of SEGMENTS) {
    await page.evaluate(
      (id) => window.__perf.store.getState().revealVillageSegment(id, "probe"),
      id,
    );
    await sleep(settle);
  }
}

export { sleep };
