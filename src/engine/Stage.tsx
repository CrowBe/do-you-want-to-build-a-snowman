import { Suspense, useMemo, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PCFSoftShadowMap } from "three";
import { NeutralToneMapping, SRGBColorSpace, WebGPURenderer } from "three/webgpu";
import { PointLightPool } from "./PointLightPool";
import { installCensusProbe } from "./census";
import { createResolutionGovernor } from "./adaptiveResolution";
import { PostStage, type PostProfile } from "./PostStage";
import type { Vec3 } from "./types";

/**
 * The scene a game is played in, as one module over one description.
 *
 * Everything here used to sit in the game's own canvas file, interleaved line
 * by line with the things only that game chooses: renderer creation next to a
 * palette, the shadow map next to a winter sun, the light pool next to the
 * village's own children. A second game would have kept about half the file and
 * had to find out which half.
 *
 * So the split is the interface. A `StageProfile` is everything a game decides
 * about how its world is lit and rendered — declared as data, not as JSX. What
 * a game does not decide is in here: which renderer, how it is initialised,
 * tone mapping, shadow type, the fixed point-light pool, and the census probe a performance run drives.
 *
 * The three rules the harness is opinionated about, all of them measured:
 *
 * - **The light count never changes.** Three.js keys shader programs on it, so
 *   mounting one more light recompiles every material in the scene. Lights come
 *   from `PointLightPool` and a profile's fixed `pointLightBudget`; nothing in a
 *   game may mount one.
 * - **Materials and geometries are shared.** See `surfaces`.
 * - **The renderer is WebGPU with a WebGL 2 fallback**, created asynchronously,
 *   which is why the canvas takes a factory rather than a configured object.
 */

/** A directional light with an optional shadow camera fitted to the play area. */
export interface KeyLight {
  position: Vec3;
  intensity: number;
  color: string;
  /** Omitted for a fill light: only one light in a scene should cast. */
  shadow?: {
    /** Half-extent of the shadow camera's box, in world units. */
    extent: number;
    mapSize: number;
    near: number;
    far: number;
    bias: number;
    normalBias: number;
    radius: number;
  };
}

export interface StageProfile {
  /** Flat colour behind everything, and the colour distance dissolves into. */
  background: string;
  fog: { color: string; near: number; far: number };
  camera: { position: Vec3; fov: number; near: number; far: number };
  /**
   * Device pixel ratio range: [floor, ceiling]. The stage starts at the ceiling
   * and steps down towards the floor while frames run long.
   */
  dpr: [number, number];
  /**
   * Exposure after tone mapping. Bright scenes need headroom or every surface
   * clips to the same flat value and the shadow tint dies.
   */
  exposure: number;
  /** Sky above, bounce below. The split is what tints shadows rather than greying them. */
  hemisphere: { sky: string; ground: string; intensity: number };
  ambient: { color: string; intensity: number };
  key: KeyLight;
  /** Fills and bounces. None of them cast. */
  fills: readonly KeyLight[];
  /** How many real point lights exist, ever. */
  pointLightBudget: number;
  /** Bloom and vignette. Omitted, the scene is drawn straight to the screen. */
  post?: PostProfile;
}

function Sun({ light }: { light: KeyLight }) {
  const { shadow } = light;
  if (!shadow) {
    return <directionalLight position={[...light.position]} intensity={light.intensity} color={light.color} />;
  }
  return (
    <directionalLight
      position={[...light.position]}
      intensity={light.intensity}
      color={light.color}
      castShadow
      shadow-mapSize={[shadow.mapSize, shadow.mapSize]}
      shadow-camera-left={-shadow.extent}
      shadow-camera-right={shadow.extent}
      shadow-camera-top={shadow.extent}
      shadow-camera-bottom={-shadow.extent}
      shadow-camera-near={shadow.near}
      shadow-camera-far={shadow.far}
      shadow-bias={shadow.bias}
      shadow-normalBias={shadow.normalBias}
      shadow-radius={shadow.radius}
    />
  );
}

/** Trades sharpness for smoothness on a device that cannot hold the frame rate. */
function AdaptiveResolution({ range }: { range: readonly [number, number] }) {
  const setDpr = useThree((state) => state.setDpr);
  const deviceRatio = typeof window === "undefined" ? 1 : window.devicePixelRatio;
  // The ceiling is the screen's own ratio where that is lower: there is no
  // sharpness to buy above it.
  const governor = useMemo(
    () => createResolutionGovernor([range[0], Math.max(range[0], Math.min(range[1], deviceRatio))]),
    [range, deviceRatio],
  );
  useFrame((_, delta) => {
    const before = governor.dpr;
    if (governor.sample(delta) !== before) setDpr(governor.dpr);
  });
  return null;
}

export function Stage({ profile, children }: { profile: StageProfile; children: ReactNode }) {
  return (
    <Canvas
      className="game-canvas"
      onCreated={({ scene, gl }) => installCensusProbe(scene, gl)}
      camera={{
        position: [...profile.camera.position],
        fov: profile.camera.fov,
        near: profile.camera.near,
        far: profile.camera.far,
      }}
      dpr={profile.dpr}
      shadows
      gl={async (props) => {
        const renderer = new WebGPURenderer({ ...(props as object), antialias: true, alpha: false });
        await renderer.init();
        // Neutral rolls highlights off without draining colour the way ACES
        // does, which matters when most of the frame is one bright surface.
        renderer.toneMapping = NeutralToneMapping;
        renderer.toneMappingExposure = profile.exposure;
        renderer.outputColorSpace = SRGBColorSpace;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = PCFSoftShadowMap;
        return renderer as never;
      }}
    >
      <color attach="background" args={[profile.background]} />
      <fog attach="fog" args={[profile.fog.color, profile.fog.near, profile.fog.far]} />

      <hemisphereLight
        args={[profile.hemisphere.sky, profile.hemisphere.ground, profile.hemisphere.intensity]}
      />
      <ambientLight color={profile.ambient.color} intensity={profile.ambient.intensity} />
      <Sun light={profile.key} />
      {profile.fills.map((fill, index) => (
        <Sun key={index} light={fill} />
      ))}

      {/* Every lamp, oven and brazier in the world burns through this fixed set
          of lights. Nothing else may mount one: the count has to stay still or
          the whole scene's shaders recompile. */}
      <PointLightPool budget={profile.pointLightBudget} />
      <AdaptiveResolution range={profile.dpr} />
      {profile.post ? <PostStage profile={profile.post} /> : null}

      <Suspense fallback={null}>{children}</Suspense>
    </Canvas>
  );
}
