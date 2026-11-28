import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RenderPipeline, type WebGPURenderer } from "three/webgpu";
import { float, mix, pass, renderOutput, smoothstep, uv } from "three/tsl";
import { bloom } from "three/addons/tsl/display/BloomNode.js";
import { fxaa } from "three/addons/tsl/display/FXAANode.js";

export interface PostProfile {
  /**
   * Glow around anything brighter than `threshold` in linear light, before tone
   * mapping — so a lit window or a lamp blooms and sunlit snow does not.
   */
  bloom: { strength: number; radius: number; threshold: number };
  /** How far the corners darken, 0 for none. */
  vignette: number;
}

/**
 * The frame, drawn through a post-processing pipeline instead of straight to
 * the screen. Mounting this takes over rendering: a frame callback with a
 * positive priority tells React Three Fiber not to draw the scene itself.
 *
 * Tone mapping moves to the end of the pipeline (`outputColorTransform`), so
 * the scene pass is linear and bloom can tell a glowing pane from bright snow.
 */
export function PostStage({ profile }: { profile: PostProfile }) {
  const gl = useThree((state) => state.gl) as unknown as WebGPURenderer;
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);

  const pipeline = useMemo(() => {
    // No multisampling. With every place open on an Iris Xe, a 4× MSAA scene
    // pass measured 34.8 fps against about 40 without it; FXAA after tone
    // mapping does the edges, and its cost was inside run-to-run noise.
    const scenePass = pass(scene, camera, { samples: 0 });
    const color = scenePass.getTextureNode("output");
    const glow = bloom(color, profile.bloom.strength, profile.bloom.radius, profile.bloom.threshold);
    const lit = color.add(glow);
    const edge = smoothstep(float(0.35), float(0.95), uv().sub(0.5).length().mul(1.4));
    const graded = mix(lit, lit.mul(1 - profile.vignette), edge);
    // Tone map and convert to sRGB here rather than at the end, because FXAA
    // finds edges by luminance and wants the picture as it will be seen.
    const pipeline = new RenderPipeline(gl, fxaa(renderOutput(graded)));
    pipeline.outputColorTransform = false;
    return pipeline;
  }, [gl, scene, camera, profile]);

  useEffect(() => {
    // Still-capture scripts place the camera by hand and then need the frame
    // drawn *without* ticking the loop, which would let the chase camera put it
    // back. This is how they reach the pipeline.
    scene.userData.drawFrame = () => pipeline.render();
    return () => {
      delete scene.userData.drawFrame;
      pipeline.dispose();
    };
  }, [pipeline, scene]);

  useFrame(() => pipeline.render(), 1);
  return null;
}
