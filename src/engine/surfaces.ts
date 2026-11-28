import {
  BoxGeometry,
  CapsuleGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  FrontSide,
  IcosahedronGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NormalBlending,
  OctahedronGeometry,
  PlaneGeometry,
  RingGeometry,
  SphereGeometry,
  SpriteMaterial,
  TorusGeometry,
  type Blending,
  type BufferGeometry,
  type Side,
  type Texture,
} from "three";

/**
 * The village's materials and geometries, one of each rather than one per mesh.
 *
 * Every `<meshStandardMaterial color="#eef4f9" roughness={1} />` written in JSX
 * becomes its own object with its own compiled shader program. The same snow
 * white is written well over a hundred times across the village and the segment
 * kit, so the world used to carry ~2,800 distinct materials for ~2,700 meshes —
 * and since three.js compiles a program per material, most of the cost of
 * opening a new place was compiling a few hundred shaders that already existed
 * somewhere else in the scene. Duplicated materials also cost a GPU state change
 * per mesh on every ordinary frame.
 *
 * `surfaces.standard({ color: "#eef4f9", roughness: 1 })` hands back the *same*
 * material every time it is asked for the same description, and `shapes.box(1,
 * 2, 3)` does the same for geometry.
 *
 * Two rules come with that.
 *
 * **Never hand a shared material to something that animates it.** A material
 * from here belongs to every mesh using it, so writing to one writes to all of
 * them — share the material a treasure fades in and out and every treasure in
 * the world flashes together. The handful of things that animate their own
 * material keep a private instance by staying written as JSX, and each is
 * commented where it sits. The same goes for geometry: `DetailGround` displaces
 * its own vertices, so its plane stays private.
 *
 * **Every parameter that changes how a material looks has to be in the key.**
 * Miss one and two different surfaces collapse into whichever was asked for
 * first, which renders subtly wrong rather than failing loudly. That is why the
 * defaults tables below are the single source of truth: the key is derived from
 * the same resolved options the material is built from, so a parameter cannot be
 * in one and not the other. Adding a parameter means adding it to the table —
 * there is no second place to remember. (`castShadow` and `receiveShadow` are
 * per-mesh, not per-material, so they are none of this module's business.)
 */

/** Anything the cache can be keyed on. Textures are module singletons already. */
type Value = string | number | boolean | Texture | null;

/**
 * Fill in every parameter the material understands, so the resolved object and
 * the cache key are always built from the same fixed set of fields.
 */
function resolve<T extends Record<string, Value>>(defaults: T, options: Partial<T>): T {
  const resolved = {} as T;
  for (const name of Object.keys(defaults) as (keyof T)[]) {
    // `??` rather than `||`, so `opacity: 0` and `transparent: false` survive.
    resolved[name] = options[name] ?? defaults[name];
  }
  return resolved;
}

function keyOf<T extends Record<string, Value>>(resolved: T) {
  return Object.values(resolved)
    .map((value) => (value !== null && typeof value === "object" ? value.uuid : String(value)))
    .join("|");
}

function pool<T extends Record<string, Value>, M>(defaults: T, build: (resolved: T) => M) {
  const cache = new Map<string, M>();
  return (options: Partial<T> = {}) => {
    const resolved = resolve(defaults, options);
    const key = keyOf(resolved);
    let material = cache.get(key);
    if (!material) {
      material = build(resolved);
      cache.set(key, material);
    }
    return material;
  };
}

/**
 * Defaults match three.js's own, so a call listing exactly the props the JSX
 * listed produces exactly the material the JSX produced.
 */
const STANDARD_DEFAULTS = {
  color: "#ffffff",
  roughness: 1,
  metalness: 0,
  emissive: "#000000",
  emissiveIntensity: 1,
  opacity: 1,
  transparent: false,
  flatShading: false,
  wireframe: false,
  depthWrite: true,
  fog: true,
  toneMapped: true,
  side: FrontSide as Side,
  map: null as Texture | null,
  /**
   * Relief without geometry. The child's wool and cloth are the only surfaces
   * near enough the camera to want it — see `proceduralTextures`.
   */
  normalMap: null as Texture | null,
};

const BASIC_DEFAULTS = {
  color: "#ffffff",
  opacity: 1,
  transparent: false,
  wireframe: false,
  depthWrite: true,
  fog: true,
  toneMapped: true,
  side: FrontSide as Side,
  blending: NormalBlending as Blending,
  map: null as Texture | null,
  vertexColors: false,
};

const SPRITE_DEFAULTS = {
  color: "#ffffff",
  opacity: 1,
  transparent: false,
  depthWrite: true,
  fog: true,
  toneMapped: true,
  blending: NormalBlending as Blending,
  map: null as Texture | null,
};

/** The parameters a lit surface is described by, for passing one around. */
export type StandardSurface = Partial<typeof STANDARD_DEFAULTS>;

export const surfaces = {
  /** A lit surface: snow, timber, stone, painted metal, glowing lamp glass. */
  standard: pool(STANDARD_DEFAULTS, (resolved) => new MeshStandardMaterial(resolved)),
  /** An unlit surface: sparkles, cracks in ice, aurora ribbons, tap targets. */
  basic: pool(BASIC_DEFAULTS, (resolved) => new MeshBasicMaterial(resolved)),
  /** A billboard: the soft halo every lit thing carries. */
  sprite: pool(SPRITE_DEFAULTS, (resolved) => new SpriteMaterial(resolved)),
};

/**
 * Geometry is cheaper to duplicate than a material — no shader hangs off it —
 * but a village of 2,700 meshes carrying 2,700 buffers is still 2,700 uploads
 * and 2,700 chances to miss a draw-call batch.
 */
function shape<A extends (string | number | boolean | undefined)[], G extends BufferGeometry>(
  Kind: new (...args: A) => G,
) {
  const cache = new Map<string, G>();
  return (...args: A) => {
    const key = args.join("|");
    let geometry = cache.get(key);
    if (!geometry) {
      geometry = new Kind(...args);
      cache.set(key, geometry);
    }
    return geometry;
  };
}

export const shapes = {
  box: shape(BoxGeometry),
  capsule: shape(CapsuleGeometry),
  circle: shape(CircleGeometry),
  cone: shape(ConeGeometry),
  cylinder: shape(CylinderGeometry),
  dodecahedron: shape(DodecahedronGeometry),
  icosahedron: shape(IcosahedronGeometry),
  octahedron: shape(OctahedronGeometry),
  plane: shape(PlaneGeometry),
  ring: shape(RingGeometry),
  sphere: shape(SphereGeometry),
  torus: shape(TorusGeometry),
};
