import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { Physics } from "@react-three/rapier";
import { PCFShadowMap } from "three";
import { ACESFilmicToneMapping, SRGBColorSpace, WebGPURenderer } from "three/webgpu";
import { VILLAGE_PALETTE } from "../game/constants";
import { Player } from "../player/Player";
import { SnowPeople } from "../snowpeople/SnowPeople";
import { DraftSnowPerson } from "../snowpeople/building/DraftSnowPerson";
import { Village } from "../world/village/Village";
import { WorldMaterials } from "../world/materials/WorldMaterials";
import { Atmosphere } from "./Atmosphere";
import { FollowCamera } from "./FollowCamera";

export function GameCanvas() {
  return (
    <Canvas
      className="game-canvas"
      camera={{ position: [6, 7.4, -11], fov: 44, near: 0.1, far: 95 }}
      dpr={[1, 1.85]}
      shadows
      gl={async (props) => {
        const renderer = new WebGPURenderer({ ...(props as object), antialias: true, alpha: false });
        await renderer.init();
        renderer.toneMapping = ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.04;
        renderer.outputColorSpace = SRGBColorSpace;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = PCFShadowMap;
        return renderer as never;
      }}
    >
      <color attach="background" args={[VILLAGE_PALETTE.sky]} />
      <fog attach="fog" args={[VILLAGE_PALETTE.sky, 25, 60]} />
      <hemisphereLight args={["#e6f7ff", "#62758a", 1.18]} />
      <ambientLight color="#d9efff" intensity={0.08} />
      <directionalLight
        position={[-11, 16, -9]}
        intensity={3.05}
        color="#fff0c2"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-19}
        shadow-camera-right={19}
        shadow-camera-top={19}
        shadow-camera-bottom={-19}
        shadow-camera-near={1}
        shadow-camera-far={52}
        shadow-bias={-0.00025}
        shadow-normalBias={0.022}
      />
      <directionalLight position={[10, 8, 8]} intensity={0.44} color="#93d3ff" />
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
