import { useLayoutEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { Group } from "three";
import { shapes, surfaces } from "../engine";
import type { SnowPersonLoadout } from "../game/types";
import { SnowPersonModel } from "../snowpeople/SnowPersonModel";

interface SnowPersonPreviewProps {
  loadout: Partial<SnowPersonLoadout>;
  snowLayers: number;
}

function PreviewCamera() {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);

  useLayoutEffect(() => {
    const zoom = Math.max(1, (0.77 * size.height) / size.width);
    camera.position.set(1.9 * zoom, 0.94 + 1.11 * zoom, 4.75 * zoom);
    camera.lookAt(0, 0.94, 0);
  }, [camera, size]);

  return null;
}

function PreviewModel({ loadout, snowLayers }: SnowPersonPreviewProps) {
  const group = useRef<Group>(null);
  const bounce = useRef(0);
  useLayoutEffect(() => {
    bounce.current = 1;
  }, [loadout, snowLayers]);

  useFrame(({ clock }, delta) => {
    if (!group.current) return;
    bounce.current = Math.max(0, bounce.current - delta * 2.6);
    const wave = Math.sin(bounce.current * Math.PI * 2) * bounce.current;
    group.current.scale.set(0.78 + wave * 0.08, 0.78 - wave * 0.12, 0.78);
    group.current.rotation.y = 0.03 + Math.sin(clock.elapsedTime * 0.55) * 0.11;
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
        camera={{ position: [1.9, 2.05, 4.75], fov: 29, near: 0.1, far: 30 }}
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
        <mesh
          position={[0, -0.02, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
          geometry={shapes.circle(1.04, 40)}
          material={surfaces.standard({ color: "#f7fcff", roughness: 0.96, transparent: true, opacity: 0.86 })}
        />
        <mesh
          position={[0, 0.005, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          geometry={shapes.ring(0.94, 0.98, 40)}
          material={surfaces.basic({ color: "#7cbcd3", transparent: true, opacity: 0.5 })}
        />
      </Canvas>
    </div>
  );
}
