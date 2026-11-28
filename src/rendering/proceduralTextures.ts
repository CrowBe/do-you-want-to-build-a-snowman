import {
  CanvasTexture,
  ClampToEdgeWrapping,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
} from "three";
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

/**
 * Tangent-space normals derived from a greyscale height field.
 *
 * The child's wool, fleece and coat cloth are the only surfaces in the village
 * close enough to the camera for their *weave* to read, and a colour map alone
 * cannot give a knit its relief: what sells chunky wool is the low winter sun
 * catching one side of every stitch. Sobel over the height canvas is enough,
 * and it keeps the two maps honest — the ridges in the normals cannot drift
 * away from the ridges in the colour, because both are drawn by one pass.
 *
 * Normal maps are data rather than colour, so they deliberately stay in the
 * default (linear) colour space.
 */
function normalFromHeight(source: HTMLCanvasElement, strength: number) {
  const size = source.width;
  const height = source.getContext("2d")!.getImageData(0, 0, size, size).data;
  const { canvas, context } = createCanvas(size, size);
  const image = context.createImageData(size, size);
  // Wrapped sampling, so the seam of a tiling texture is as smooth as its middle.
  const at = (x: number, y: number) =>
    height[((((y % size) + size) % size) * size + (((x % size) + size) % size)) * 4] / 255;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      // Canvas y runs down and the texture is flipped on upload, so the green
      // channel takes the gradient as-is to end up pointing up in tangent space.
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const length = Math.hypot(dx, dy, 1);
      const index = (y * size + x) * 4;
      image.data[index] = (-dx / length) * 127.5 + 127.5;
      image.data[index + 1] = (dy / length) * 127.5 + 127.5;
      image.data[index + 2] = (1 / length) * 127.5 + 127.5;
      image.data[index + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);

  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

/** A colour map and the normals that go with it, for one cloth. */
export interface ClothSurface {
  map: CanvasTexture;
  normalMap: CanvasTexture;
}

/**
 * Cloth is drawn twice: once in colour, once as height.
 *
 * The colour pass is deliberately near-white — a material's own colour is
 * multiplied through it, so one knit serves a berry hat, a gold scarf and a
 * cream mitten without three textures or three shaders.
 */
function cloth(size: number, strength: number, draw: (
  context: CanvasRenderingContext2D,
  ink: (light: number) => string,
) => void): ClothSurface {
  const colour = createCanvas(size, size);
  // Shading in the colour pass stays shallow: deep grooves painted into albedo
  // read as dirt under a bright sun, where the same grooves in the normals read
  // as depth.
  draw(colour.context, (light) => {
    const value = Math.round(190 + light * 65);
    return `rgb(${value},${value},${value})`;
  });
  const relief = createCanvas(size, size);
  draw(relief.context, (light) => {
    const value = Math.round(128 + light * 127);
    return `rgb(${value},${value},${value})`;
  });

  const map = new CanvasTexture(colour.canvas);
  map.colorSpace = SRGBColorSpace;
  map.wrapS = RepeatWrapping;
  map.wrapT = RepeatWrapping;
  map.anisotropy = 4;
  return { map, normalMap: normalFromHeight(relief.canvas, strength) };
}

const knitSurfaces = new Map<number, ClothSurface>();

/**
 * Chunky knitted wool: rows of offset stitches, each a ridge with a groove
 * either side of it.
 *
 * `stitches` is how many rows fit across the whole of a surface's UVs, so a
 * bobble hat asks for more of them than a scarf tail does and the stitch stays
 * roughly one size across the whole outfit. Every stitch is drawn at its
 * wrapped copies as well, so the tile has no seam.
 */
export function getKnitSurface(stitches = 12) {
  const cached = knitSurfaces.get(stitches);
  if (cached) return cached;

  const size = 256;
  const cell = size / stitches;
  const surface = cloth(size, 2.6, (context, ink) => {
    context.fillStyle = ink(-0.35);
    context.fillRect(0, 0, size, size);
    context.lineCap = "round";
    context.lineJoin = "round";

    const stitch = (x: number, y: number) => {
      // The raised loop.
      context.lineWidth = cell * 0.44;
      context.strokeStyle = ink(0.85);
      context.beginPath();
      context.moveTo(x - cell * 0.34, y + cell * 0.86);
      context.quadraticCurveTo(x, y - cell * 0.16, x + cell * 0.34, y + cell * 0.86);
      context.stroke();
      // The shadowed dip where it passes under the row above.
      context.lineWidth = cell * 0.16;
      context.strokeStyle = ink(-0.7);
      context.beginPath();
      context.moveTo(x - cell * 0.5, y + cell * 0.96);
      context.quadraticCurveTo(x, y + cell * 0.12, x + cell * 0.5, y + cell * 0.96);
      context.stroke();
    };

    for (let row = -1; row <= stitches; row += 1) {
      for (let column = -1; column <= stitches; column += 1) {
        stitch((column + (row % 2 ? 0.5 : 0)) * cell + cell * 0.5, row * cell);
      }
    }
  });

  knitSurfaces.set(stitches, surface);
  return surface;
}

let fleeceSurface: ClothSurface | null = null;

/**
 * Fleece: the fur trim on a hood, a cuff, a boot top. Short strokes at every
 * angle, dense enough that no single one of them is legible.
 */
export function getFleeceSurface() {
  if (fleeceSurface) return fleeceSurface;

  const size = 256;
  fleeceSurface = cloth(size, 1.9, (context, ink) => {
    context.fillStyle = ink(-0.1);
    context.fillRect(0, 0, size, size);
    context.lineCap = "round";
    const random = mulberry32(90210);
    for (let index = 0; index < 1400; index += 1) {
      const x = random() * size;
      const y = random() * size;
      const angle = random() * Math.PI * 2;
      const length = 4 + random() * 9;
      context.lineWidth = 1.4 + random() * 2.2;
      context.strokeStyle = ink(random() > 0.42 ? 0.5 + random() * 0.5 : -0.55 - random() * 0.4);
      context.beginPath();
      context.moveTo(x, y);
      // Drawn across the wrap as well, so a strand never stops at the seam.
      context.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
      context.stroke();
    }
  });
  return fleeceSurface;
}

let weaveSurface: ClothSurface | null = null;

/**
 * Coat and trouser cloth: a fine twill, plus the faint irregularity of
 * something that has been worn and snowed on. Much shallower than the knit —
 * this one is meant to stop a large panel reading as painted plastic, not to be
 * noticed on its own.
 */
export function getWeaveSurface() {
  if (weaveSurface) return weaveSurface;

  const size = 256;
  weaveSurface = cloth(size, 0.4, (context, ink) => {
    context.fillStyle = ink(0.1);
    context.fillRect(0, 0, size, size);
    context.lineWidth = 1;
    // Faint, and faint on purpose: a twill you can pick out at a glance is a
    // pinstripe suit. This one is only here to stop a large flat panel of coat
    // reading as moulded plastic.
    for (let offset = -size; offset < size * 2; offset += 7) {
      context.strokeStyle = ink(offset % 14 === 0 ? 0.2 : -0.18);
      context.beginPath();
      context.moveTo(offset, 0);
      context.lineTo(offset + size, size);
      context.stroke();
    }
    const random = mulberry32(4242);
    for (let index = 0; index < 900; index += 1) {
      context.globalAlpha = 0.1 + random() * 0.12;
      context.fillStyle = ink(random() > 0.5 ? 0.5 : -0.5);
      context.fillRect(random() * size, random() * size, 1 + random() * 2, 1 + random() * 2);
    }
    context.globalAlpha = 1;
  });
  return weaveSurface;
}

let auroraTexture: CanvasTexture | null = null;

/**
 * An aurora curtain, for additive blending: black is invisible, so the shape
 * is all in the brightness. Bright along the hem, fading upwards, soft at both
 * sides, and combed into vertical streaks — without it a ribbon is a lit
 * rectangle hanging in the sky.
 */
export function getAuroraTexture() {
  if (auroraTexture) return auroraTexture;

  const width = 256;
  const height = 128;
  const { canvas, context } = createCanvas(width, height);
  const image = context.createImageData(width, height);
  for (let x = 0; x < width; x += 1) {
    const u = x / (width - 1);
    const sides = Math.sin(Math.PI * u) ** 1.6;
    const streak =
      0.55 + 0.25 * Math.sin(u * 47.0) + 0.2 * Math.sin(u * 113.0 + 1.7) * Math.sin(u * 19.0);
    // The hem wanders, so the curtain's lower edge is a fold rather than a ruler.
    const hem = 0.78 + 0.08 * Math.sin(u * 9.0) + 0.04 * Math.sin(u * 23.0);
    for (let y = 0; y < height; y += 1) {
      const v = y / (height - 1);
      const below = v > hem ? Math.exp(-(((v - hem) * 40) ** 2)) : 1;
      const rise = v <= hem ? Math.pow(v / hem, 2.2) : 1;
      const value = Math.max(0, Math.min(1, sides * streak * rise * below));
      const index = (y * width + x) * 4;
      image.data[index] = image.data[index + 1] = image.data[index + 2] = Math.round(value * 255);
      image.data[index + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);

  auroraTexture = new CanvasTexture(canvas);
  auroraTexture.colorSpace = SRGBColorSpace;
  return auroraTexture;
}
