import { useLayoutEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { Group } from "three";
import type { SnowPersonLoadout } from "../game/types";
import { SnowPersonModel } from "../snowpeople/SnowPersonModel";

interface SnowPersonPreviewProps {
  loadout: Partial<SnowPersonLoadout>;
  snowLayers: number;
}

function PreviewCamera() {
  const camera = useThree((state) => state.camera);

  useLayoutEffect(() => {
    camera.lookAt(0, 0.94, 0);
  }, [camera]);

  return null;
}

function PreviewModel({ loadout, snowLayers }: SnowPersonPreviewProps) {
  const group = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (!group.current) return;
    group.current.rotation.y = -0.34 + Math.sin(clock.elapsedTime * 0.55) * 0.11;
    group.current.position.y = -0.01 + Math.sin(clock.elapsedTime * 1.5) * 0.012;
  });

  return (
    <group ref={group} scale={0.78}>
      <SnowPersonModel loadout={loadout} snowLayers={snowLayers} />
    </group>
  );
}

export function SnowPersonPreview({ loadout, snowLayers }: SnowPersonPreviewProps) {
  return (
    <div className="snow-model-preview" aria-hidden="true">
      <Canvas
        camera={{ position: [3.8, 2.72, 5.8], fov: 30, near: 0.1, far: 30 }}
        dpr={[1, 1.5]}
        gl={{ alpha: true, antialias: true }}
        shadows
      >
        <PreviewCamera />
        <hemisphereLight args={["#f2fbff", "#7d9aab", 2.1]} />
        <directionalLight
          position={[-3, 6, 4]}
          color="#fff0c8"
          intensity={3.2}
          castShadow
          shadow-mapSize={[512, 512]}
          shadow-camera-left={-2.5}
          shadow-camera-right={2.5}
          shadow-camera-top={3.5}
          shadow-camera-bottom={-1}
        />
        <directionalLight position={[4, 2, -3]} color="#9edbff" intensity={0.8} />
        <PreviewModel loadout={loadout} snowLayers={snowLayers} />
        <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[1.25, 40]} />
          <meshStandardMaterial color="#f7fcff" roughness={0.96} transparent opacity={0.86} />
        </mesh>
        <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.94, 0.98, 40]} />
          <meshBasicMaterial color="#7cbcd3" transparent opacity={0.5} />
        </mesh>
      </Canvas>
    </div>
  );
}
