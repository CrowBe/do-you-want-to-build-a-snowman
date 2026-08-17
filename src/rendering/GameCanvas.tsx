import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { Physics } from "@react-three/rapier";
import { PCFSoftShadowMap } from "three";
import { NeutralToneMapping, SRGBColorSpace, WebGPURenderer } from "three/webgpu";
import { VILLAGE_PALETTE } from "../game/constants";
import { Player } from "../player/Player";
import { SnowPeople } from "../snowpeople/SnowPeople";
import { DraftSnowPerson } from "../snowpeople/building/DraftSnowPerson";
import { Village } from "../world/village/Village";
import { WorldMaterials } from "../world/materials/WorldMaterials";
import { Atmosphere } from "./Atmosphere";
import { FollowCamera } from "./FollowCamera";
import { PointLightPool } from "./PointLightPool";
import { installPerfProbe } from "./perfProbe";

export function GameCanvas() {
  return (
    <Canvas
      className="game-canvas"
      onCreated={({ scene, gl }) => installPerfProbe(scene, gl)}
      camera={{ position: [6, 7.4, -11], fov: 44, near: 0.1, far: 190 }}
      dpr={[1, 1.85]}
      shadows
      gl={async (props) => {
        const renderer = new WebGPURenderer({ ...(props as object), antialias: true, alpha: false });
        await renderer.init();
        // Neutral rolls highlights off without draining colour the way ACES does,
        // which matters when most of the frame is bright snow.
        renderer.toneMapping = NeutralToneMapping;
        // Snow albedo sits near white, so the exposure has to leave headroom or
        // every surface clips to the same flat value and the shadow tint dies.
        renderer.toneMappingExposure = 1.14;
        renderer.outputColorSpace = SRGBColorSpace;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = PCFSoftShadowMap;
        return renderer as never;
      }}
    >
      <color attach="background" args={[VILLAGE_PALETTE.horizon]} />
      <fog attach="fog" args={[VILLAGE_PALETTE.horizon, 30, 96]} />

      {/* Cool sky above, snow-bounce below: the split is what tints shadows blue
          instead of grey, which is the defining note of the reference frames. */}
      <hemisphereLight args={["#b3d4f2", "#8aa4bd", 0.44]} />
      <ambientLight color="#fff1da" intensity={0.05} />

      {/* Low warm key sun for long raking shadows. */}
      <directionalLight
        position={[-15, 11, -8]}
        intensity={2.0}
        color="#fff2d2"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-17}
        shadow-camera-right={17}
        shadow-camera-top={17}
        shadow-camera-bottom={-17}
        shadow-camera-near={1}
        shadow-camera-far={54}
        shadow-bias={-0.0002}
        shadow-normalBias={0.03}
        shadow-radius={2.4}
      />
      {/* Cool sky fill from the opposite side keeps unlit faces readable. */}
      <directionalLight position={[12, 8, 10]} intensity={0.24} color="#9ecdf5" />
      {/* Faint upward bounce standing in for light kicking off the snow. */}
      <directionalLight position={[2, -6, 4]} intensity={0.12} color="#dceefc" />

      {/* Every lamp, oven and brazier in the world burns through this fixed set
          of lights. Nothing else may mount one: the count has to stay still or
          the whole scene's shaders recompile. */}
      <PointLightPool />

      <Suspense fallback={null}>
        <Physics gravity={[0, -15, 0]} timeStep={1 / 60}>
          <Village />
          <Player />
          <SnowPeople />
          <DraftSnowPerson />
        </Physics>
        <WorldMaterials />
        <Atmosphere />
      </Suspense>
      <FollowCamera />
    </Canvas>
  );
}
