/**
 * A matched set of stills, so a rendering change can be looked at rather than
 * only counted.
 *
 * The frame loop is stopped and the camera placed by hand for each shot: left to
 * itself `FollowCamera` puts the camera back behind the child every frame, and
 * two runs would never line up well enough to compare. The HUD is hidden for the
 * same reason — it covers the corners of every frame and none of it is what a
 * rendering change would break.
 *
 *   node scripts/perf-shots.mjs <output-directory> [--start]
 */

import { mkdir } from "node:fs/promises";
import { openEverything, sleep, withPage } from "./perf-probe-harness.mjs";

const outputDirectory = process.argv.slice(2).find((argument) => !argument.startsWith("--"));
if (!outputDirectory) {
  process.stderr.write("usage: node scripts/perf-shots.mjs <output-directory>\n");
  process.exit(1);
}
await mkdir(outputDirectory, { recursive: true });

/** Each shot: where the camera stands, and what it looks at. */
const SHOTS = [
  { name: "village", from: [7, 9, -13], at: [0, 1, -1] },
  { name: "village-square", from: [-1, 5.2, 6.5], at: [-2.5, 1.2, -0.5] },
  { name: "village-houses", from: [-12.5, 7, -12.5], at: [-3, 1.5, -4] },
  { name: "emberlight-hollow", from: [-11.5, 4.6, -2.4], at: [-18.4, 1.4, -2.4] },
  { name: "emberlight-oven", from: [-14.2, 2.6, -0.4], at: [-19.2, 1.1, -2.4] },
  { name: "starfall-overlook", from: [0, 5.4, 18.6], at: [0, 1.6, 26.5] },
  { name: "starfall-deck", from: [3.4, 2.8, 23.8], at: [-1.5, 1.5, 28.4] },
  { name: "frostfair-market", from: [10.5, 5, 5], at: [18.2, 1.5, 5] },
  { name: "mistlight-harbour", from: [0, 5, -10.6], at: [0, 1.4, -18.4] },
  { name: "woodland-glade", from: [0, 5, 10.4], at: [0, 1.4, 18] },
  { name: "snowdrop-orchard", from: [10.6, 5, 11.6], at: [10.6, 1.5, 18.4] },
  { name: "candlewick-workshop", from: [17.7, 5, 0.4], at: [17.7, 1.4, -7] },
  { name: "sugarloaf-slopes", from: [9.6, 3.4, 20.4], at: [10.4, 1.2, 26.2] },
];

/** A friend whose traits send them to the glade, and the parts to build them. */
const GLADE_FRIEND = {
  inventory: { pineCone: 1, branch: 2, bucket: 1, scarf: 1 },
  loadout: { nose: "pineCone", leftArm: "branch", rightArm: "branch", headwear: "bucket", accessory: "scarf" },
};

const hideInterface = (page) =>
  page.addStyleTag({ content: ".hud, .touch-controls, .reveal-overlay, .builder-panel { display: none !important; }" });

/**
 * Freeze the animation clock at a fixed reading.
 *
 * Without this, every still catches the snowfall, the smoke, the flames and the
 * aurora at whatever phase the last live frame left them at, and two runs differ
 * in a few percent of their pixels for reasons that have nothing to do with the
 * change under test. Stopping the clock and stepping the loop once puts every
 * animated thing at the same place in both runs, so a pixel diff means something.
 *
 * A zero delta is deliberate too: it holds the camera exactly where this script
 * put it, since `FollowCamera` interpolates by `1 - exp(-rate * delta)`.
 */
const CLOCK_READING = 8;

const freezeClock = (page) =>
  page.evaluate((reading) => {
    const state = window.__perf.scene.__r3f.root.getState();
    state.setFrameloop("never");
    state.clock.stop();
    state.clock.autoStart = false;
    state.clock.running = false;
    state.clock.elapsedTime = reading;
  }, CLOCK_READING);

/** One step of the loop, so everything animated lands on the frozen reading. */
const stepLoop = (page) =>
  page.evaluate(() => window.__perf.scene.__r3f.root.getState().advance(performance.now()));

/**
 * Place the camera and draw. Not in the same tick as `stepLoop`: stepping the
 * loop lets the chase camera draw its own view, and a post-processing pass
 * renders the scene at most once per animation frame, so a draw straight after
 * it would hand back that view instead of this one.
 */
const drawShot = (page, shot) =>
  page.evaluate((shot) => {
    const state = window.__perf.scene.__r3f.root.getState();
    state.camera.position.set(...shot.from);
    state.camera.lookAt(...shot.at);
    state.camera.updateMatrixWorld();
    const scene = window.__perf.scene;
    if (scene.userData.drawFrame) scene.userData.drawFrame();
    else state.gl.render(scene, state.camera);
  }, shot);

const resume = (page) =>
  page.evaluate(() => {
    const state = window.__perf.scene.__r3f.root.getState();
    state.clock.autoStart = true;
    state.clock.start();
    state.setFrameloop("always");
  });

const take = async (page, shot) => {
  await stepLoop(page);
  await sleep(100);
  await drawShot(page, shot);
  await sleep(600);
  // WebGPU hands frames over asynchronously, so draw it twice.
  await drawShot(page, shot);
  await sleep(600);
  await page.screenshot({ path: `${outputDirectory}/${shot.name}.png` });
  process.stdout.write(`${outputDirectory}/${shot.name}.png\n`);
};

await withPage(async (page) => {
  await hideInterface(page);

  // A trail caught halfway open, which is the one state that only exists while a
  // friend is actually walking: plates pressing flat behind them, banks parting,
  // the near lamps lit and the far ones still dark.
  await page.evaluate((friend) => {
    const store = window.__perf.store;
    store.setState({ inventory: friend.inventory, snowDraft: { snowLayers: 3, loadout: friend.loadout } });
    store.getState().completeSnowPerson();
  }, GLADE_FRIEND);
  // The one shot that cannot be made repeatable: how far the friend has walked
  // depends on real elapsed time, so this is for looking at, not for diffing.
  await sleep(13000);
  await freezeClock(page);
  await take(page, { name: "trail-mid-walk", from: [-4.8, 3.4, 0.6], at: [0.2, 0.5, 9.5] });
  await resume(page);

  // Treasures are spawned from a shuffled bag, so they land somewhere different
  // on every load, and a finished friend stands wherever their walk happened to
  // end. Both wander across the frame and swamp a comparison with differences
  // that are nothing to do with rendering, so the rest of the shots are taken
  // without them.
  await page.evaluate(() => window.__perf.store.setState({ worldMaterials: [], snowPeople: [] }));

  await openEverything(page);
  // Let every rising piece settle and every puff ring die before anything else is
  // photographed, so a still is of the finished place rather than mid-animation.
  await sleep(4000);

  await freezeClock(page);
  for (const shot of SHOTS) await take(page, shot);

  // The builder panel runs a second canvas on a second renderer, and the shared
  // materials are used by both. Worth a look on its own: if a material could not
  // be handed to two renderers, this is where it would show.
  await resume(page);
  await page.evaluate((friend) => {
    const store = window.__perf.store;
    store.setState({ inventory: friend.inventory, snowDraft: { snowLayers: 3, loadout: friend.loadout } });
    store.getState().openBuilder();
  }, GLADE_FRIEND);
  await page.addStyleTag({ content: ".builder-panel { display: revert !important; }" });
  await sleep(3000);
  await page.screenshot({ path: `${outputDirectory}/builder-preview.png` });
  process.stdout.write(`${outputDirectory}/builder-preview.png\n`);
}, { start: process.argv.includes("--start") });
