import { CanvasTexture, ClampToEdgeWrapping, LinearMipmapLinearFilter, SRGBColorSpace } from "three";
import { BUILD_SITE_POSITION, WORLD_HALF_SIZE } from "../game/constants";

/**
 * Canvas-generated textures. The renderer runs on WebGPU when available and on
 * the WebGL 2 backend otherwise, so the art relies on plain textures and
 * standard materials rather than a hand-written shader, which would only
 * compile on one of the two backends.
 */

function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("2D canvas context unavailable");
  return { canvas, context };
}

function transparent(hex: string) {
  const value = parseInt(hex.slice(1), 16);
  return `rgba(${(value >> 16) & 255},${(value >> 8) & 255},${value & 255},0)`;
}

/** Soft-edged blob, the building block for every organic mark in the snow. */
function stampBlob(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha: number,
  core = 0.25,
) {
  const gradient = context.createRadialGradient(x, y, radius * core, x, y, radius);
  gradient.addColorStop(0, color);
  // Fade to a transparent version of the same colour: fading to transparent
  // white would lighten the rim of every dark mark.
  gradient.addColorStop(1, transparent(color));
  context.globalAlpha = alpha;
  context.fillStyle = gradient;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
  context.globalAlpha = 1;
}

const GROUND_WORLD_SIZE = WORLD_HALF_SIZE * 2;

/** Trails are stamped along hand-authored spines so their edges stay organic. */
const PATH_SPINES: { points: [number, number][]; width: number }[] = [
  { points: [[0, -13.4], [0.16, -9], [-0.12, -5], [0, -1.2], [0.14, 3], [-0.1, 7.5], [0.05, 12.6]], width: 1.32 },
  { points: [[-12.4, -2.34], [-8, -2.1], [-4, -2.3], [0, -2.16], [4.2, -2.34], [8.4, -2.06], [12.4, -2.28]], width: 1.2 },
  { points: [[-1.6, -2.2], [-3.2, -1.6], [-4.6, -1.1], [-5.4, -0.8]], width: 0.95 },
  { points: [[-7.2, -3.4], [-7.1, -2.9], [-6.4, -2.5], [-5.2, -2.3]], width: 0.8 },
  { points: [[7.4, -3.6], [7.3, -3.1], [6.6, -2.7], [5.4, -2.4]], width: 0.8 },
  { points: [[-7.5, 2.9], [-7.2, 1.6], [-5.6, 0.6], [-3.6, 0.4], [-2.1, 1]], width: 0.78 },
  { points: [[7.5, 3], [7.2, 1.7], [5.6, 0.8], [3.9, 0.6], [2.6, 1.2]], width: 0.78 },
  { points: [[6.7, -1.4], [6.4, -1.9], [6.5, -2.2]], width: 0.7 },
  { points: [[2.7, 1.4], [2.6, 0.4], [2.2, -0.6]], width: 0.62 },
];

const PLAZA = { x: 0, z: 1, radius: 3.28 };

function samplePath(points: [number, number][], t: number): [number, number] {
  const scaled = t * (points.length - 1);
  const index = Math.min(points.length - 2, Math.floor(scaled));
  const local = scaled - index;
  const [ax, az] = points[index];
  const [bx, bz] = points[index + 1];
  return [ax + (bx - ax) * local, az + (bz - az) * local];
}

let groundTexture: CanvasTexture | null = null;

/**
 * The village floor: creamy snow with cool shadow pooling, worn packed-snow
 * trails, and a plaza. Baking the trails here replaces the flat tinted planes
 * the paths used to be, so their edges blend into the snow instead of cutting
 * hard rectangles across it.
 */
export function getSnowGroundTexture(size = 2048) {
  if (groundTexture) return groundTexture;

  const { canvas, context } = createCanvas(size, size);
  const random = mulberry32(20240118);
  const unit = size / GROUND_WORLD_SIZE;
  const px = (x: number) => (x + WORLD_HALF_SIZE) * unit;
  const py = (z: number) => (z + WORLD_HALF_SIZE) * unit;

  context.fillStyle = "#eaf0f6";
  context.fillRect(0, 0, size, size);

  // Broad drifted snow: warm crests against cool troughs gives the flat plane
  // some read-at-a-glance form even before geometry and shadows land on it.
  for (let index = 0; index < 260; index += 1) {
    const radius = (0.7 + random() * 3.4) * unit;
    stampBlob(context, random() * size, random() * size, radius, "#ffffff", 0.3 + random() * 0.24, 0.1);
  }
  for (let index = 0; index < 200; index += 1) {
    const radius = (0.9 + random() * 3.8) * unit;
    stampBlob(context, random() * size, random() * size, radius, "#c3d9ea", 0.16 + random() * 0.2, 0.05);
  }
  for (let index = 0; index < 110; index += 1) {
    const radius = (0.5 + random() * 1.5) * unit;
    stampBlob(context, random() * size, random() * size, radius, "#fbf0dc", 0.2 + random() * 0.16, 0.08);
  }

  // Packed trails.
  const stampTrail = (points: [number, number][], width: number) => {
    const steps = 190;
    for (let step = 0; step <= steps; step += 1) {
      const [x, z] = samplePath(points, step / steps);
      const jitterX = (random() - 0.5) * width * 0.5;
      const jitterZ = (random() - 0.5) * width * 0.5;
      const radius = width * (0.78 + random() * 0.5) * unit;
      stampBlob(context, px(x + jitterX), py(z + jitterZ), radius, "#d4cfc3", 0.15 + random() * 0.13, 0.32);
    }
  };
  PATH_SPINES.forEach((spine) => stampTrail(spine.points, spine.width));

  // Plaza: a worn ring plus a lightly trodden centre.
  for (let index = 0; index < 420; index += 1) {
    const angle = (index / 420) * Math.PI * 2;
    const radius = PLAZA.radius + (random() - 0.5) * 0.55;
    stampBlob(
      context,
      px(PLAZA.x + Math.cos(angle) * radius),
      py(PLAZA.z + Math.sin(angle) * radius),
      (0.5 + random() * 0.42) * unit,
      "#cfc9bb",
      0.14 + random() * 0.12,
      0.3,
    );
  }
  for (let index = 0; index < 240; index += 1) {
    const angle = random() * Math.PI * 2;
    const radius = Math.sqrt(random()) * PLAZA.radius * 0.92;
    stampBlob(
      context,
      px(PLAZA.x + Math.cos(angle) * radius),
      py(PLAZA.z + Math.sin(angle) * radius),
      (0.4 + random() * 0.5) * unit,
      "#dcd6c9",
      0.1 + random() * 0.1,
      0.2,
    );
  }

  // Trodden snow around the build circle.
  for (let index = 0; index < 260; index += 1) {
    const angle = random() * Math.PI * 2;
    const radius = 1.5 + Math.sqrt(random()) * 1.4;
    stampBlob(
      context,
      px(BUILD_SITE_POSITION[0] + Math.cos(angle) * radius),
      py(BUILD_SITE_POSITION[2] + Math.sin(angle) * radius),
      (0.32 + random() * 0.34) * unit,
      "#ded8cb",
      0.1 + random() * 0.1,
      0.2,
    );
  }

  // Scuffs: shallow shadowed dents where the snow has been walked through.
  context.globalAlpha = 1;
  for (let index = 0; index < 620; index += 1) {
    const spine = PATH_SPINES[Math.floor(random() * PATH_SPINES.length)];
    const [x, z] = samplePath(spine.points, random());
    const offsetX = (random() - 0.5) * spine.width * 1.5;
    const offsetZ = (random() - 0.5) * spine.width * 1.5;
    stampBlob(
      context,
      px(x + offsetX),
      py(z + offsetZ),
      (0.06 + random() * 0.11) * unit,
      "#9aa4ae",
      0.1 + random() * 0.14,
      0.4,
    );
  }

  // Fine sparkle. Kept faint so it reads as glitter rather than noise.
  for (let index = 0; index < 5200; index += 1) {
    const x = random() * size;
    const y = random() * size;
    context.globalAlpha = 0.16 + random() * 0.3;
    context.fillStyle = random() > 0.35 ? "#ffffff" : "#dff2ff";
    const dot = 1 + Math.floor(random() * 2);
    context.fillRect(x, y, dot, dot);
  }
  context.globalAlpha = 1;

  groundTexture = new CanvasTexture(canvas);
  groundTexture.colorSpace = SRGBColorSpace;
  groundTexture.wrapS = ClampToEdgeWrapping;
  groundTexture.wrapT = ClampToEdgeWrapping;
  groundTexture.minFilter = LinearMipmapLinearFilter;
  groundTexture.generateMipmaps = true;
  groundTexture.anisotropy = 8;
  return groundTexture;
}

let skyTexture: CanvasTexture | null = null;

/**
 * Vertical sky gradient: deep winter blue overhead easing into a warm, hazy
 * band at the horizon so the distant ridges have something to dissolve into.
 */
export function getSkyGradientTexture() {
  if (skyTexture) return skyTexture;

  const height = 512;
  const { canvas, context } = createCanvas(4, height);
  // Canvas y=0 maps to the top of the sphere.
  const gradient = context.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0.0, "#3f8fce");
  gradient.addColorStop(0.16, "#5aa4d9");
  gradient.addColorStop(0.34, "#8cc6e8");
  gradient.addColorStop(0.46, "#bfdff0");
  gradient.addColorStop(0.53, "#e6f2f6");
  gradient.addColorStop(0.58, "#f8ecd6");
  gradient.addColorStop(0.68, "#e3edf1");
  gradient.addColorStop(1.0, "#cfdfe6");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 4, height);

  skyTexture = new CanvasTexture(canvas);
  skyTexture.colorSpace = SRGBColorSpace;
  skyTexture.wrapS = ClampToEdgeWrapping;
  skyTexture.wrapT = ClampToEdgeWrapping;
  return skyTexture;
}

let glowTexture: CanvasTexture | null = null;

/** Soft radial falloff used for additive lamp and window glows. */
export function getGlowTexture() {
  if (glowTexture) return glowTexture;

  const size = 128;
  const { canvas, context } = createCanvas(size, size);
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.22, "rgba(255,244,214,0.72)");
  gradient.addColorStop(0.55, "rgba(255,206,126,0.22)");
  gradient.addColorStop(1, "rgba(255,190,110,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);

  glowTexture = new CanvasTexture(canvas);
  glowTexture.colorSpace = SRGBColorSpace;
  return glowTexture;
}

let smokeTexture: CanvasTexture | null = null;

/**
 * Soft puff for chimney smoke. Solid translucent spheres read as glass bubbles
 * sitting in front of the house; a radial falloff reads as smoke.
 */
export function getSmokeTexture() {
  if (smokeTexture) return smokeTexture;

  const size = 128;
  const { canvas, context } = createCanvas(size, size);
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, "rgba(248,252,253,0.72)");
  gradient.addColorStop(0.4, "rgba(238,246,249,0.36)");
  gradient.addColorStop(0.75, "rgba(228,238,243,0.1)");
  gradient.addColorStop(1, "rgba(228,238,243,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);

  smokeTexture = new CanvasTexture(canvas);
  smokeTexture.colorSpace = SRGBColorSpace;
  return smokeTexture;
}

let flakeTexture: CanvasTexture | null = null;

/** Round, soft snowflake sprite — sharper than a lit icosahedron at this size. */
export function getFlakeTexture() {
  if (flakeTexture) return flakeTexture;

  const size = 64;
  const { canvas, context } = createCanvas(size, size);
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.42, "rgba(255,255,255,0.85)");
  gradient.addColorStop(0.72, "rgba(226,242,255,0.28)");
  gradient.addColorStop(1, "rgba(226,242,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);

  flakeTexture = new CanvasTexture(canvas);
  flakeTexture.colorSpace = SRGBColorSpace;
  return flakeTexture;
}
