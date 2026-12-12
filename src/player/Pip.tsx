import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { shapes, surfaces } from "../engine";
import { giggle } from "../audio/gameAudio";
import { useGameStore } from "../game/state/gameStore";
import { playerRuntime } from "./playerRuntime";
import { POND } from "./adventure";

const white = surfaces.standard({ color: "#fffaf1" });
const red = surfaces.standard({ color: "#e22b46" });
const pink = surfaces.standard({ color: "#ff9894" });
const eye = surfaces.standard({ color: "#312339", roughness: 0.24 });
const ball = shapes.sphere(1, 16, 12);

export function Pip() {
  const bunny = useRef<Group>(null);
  const ears = useRef<Group>(null);
  const cheer = useRef(0);
  useFrame(({ clock, camera }, delta) => {
    const root = bunny.current;
    if (!root || !ears.current) return;
    const { position, cameraYaw } = playerRuntime;
    const { mode } = useGameStore.getState();
    const skating = mode === "skating";
    const x = mode === "reveal" ? -6.05 : skating ? POND.x - 1.3 : position.x + Math.cos(cameraYaw) * 0.95;
    const z = mode === "reveal" ? -1.1 : skating ? POND.z - 1.35 : position.z - Math.sin(cameraYaw) * 0.95;
    const d = Math.hypot(x - root.position.x, z - root.position.z);
    const factor = 1 - Math.exp(-delta * 5);
    root.position.x += (x - root.position.x) * factor;
    root.position.z += (z - root.position.z) * factor;
    cheer.current = Math.max(0, cheer.current - delta);
    const t = clock.elapsedTime;
    const happy = cheer.current > 0 || skating || mode === "reveal";
    const hop = happy ? 0.34 : Math.min(0.22, d * 0.28);
    root.position.y = 0.055 + hop * Math.abs(Math.sin(t * 8));
    root.rotation.y =
      Math.atan2(camera.position.x - root.position.x, camera.position.z - root.position.z) +
      (happy ? Math.sin(t * 10) * 0.45 : 0.2);
    root.rotation.z = Math.sin(t * 3) * 0.06;
    ears.current.rotation.x = Math.sin(t * 6) * (0.07 + hop);
    root.scale.y = 1 + Math.sin(t * 3.2) * 0.035;
  });
  return (
    <group
      ref={bunny}
      position={[-0.8, 0, -3]}
      name="Pip"
      onClick={(event) => {
        event.stopPropagation();
        cheer.current = 1.3;
        giggle();
      }}
    >
      <mesh geometry={ball} material={white} position={[0, 0.26, 0]} scale={[0.24, 0.26, 0.21]} castShadow />
      <mesh geometry={ball} material={white} position={[0, 0.59, 0]} scale={[0.31, 0.27, 0.27]} castShadow />
      <group ref={ears} position={[0, 0.75, 0]}>
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.11, 0, 0]} rotation={[0, 0, -side * 0.32]}>
            <mesh geometry={ball} material={white} position={[0, 0.19, 0]} scale={[0.094, 0.25, 0.076]} />
            <mesh geometry={ball} material={pink} position={[0, 0.2, 0.047]} scale={[0.056, 0.18, 0.035]} />
          </group>
        ))}
      </group>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh
            geometry={ball}
            material={eye}
            position={[side * 0.122, 0.62, 0.246]}
            scale={[0.036, 0.047, 0.024]}
          />
          <mesh geometry={ball} material={white} position={[side * 0.122 - 0.01, 0.637, 0.268]} scale={0.011} />
          <mesh
            geometry={ball}
            material={pink}
            position={[side * 0.176, 0.54, 0.216]}
            scale={[0.05, 0.027, 0.014]}
          />
          <mesh
            geometry={ball}
            material={white}
            position={[side * 0.135, 0.08, 0.094]}
            scale={[0.11, 0.078, 0.135]}
          />
          <mesh
            geometry={ball}
            material={white}
            position={[side * 0.176, 0.256, 0.134]}
            scale={[0.076, 0.096, 0.08]}
          />
        </group>
      ))}
      <mesh geometry={ball} material={pink} position={[0, 0.57, 0.27]} scale={[0.036, 0.026, 0.022]} />
      <mesh geometry={ball} material={red} position={[0, 0.385, 0]} scale={[0.27, 0.09, 0.24]} />
      <mesh
        geometry={ball}
        material={red}
        rotation={[0, 0, 0.45]}
        position={[0.176, 0.26, 0.18]}
        scale={[0.066, 0.165, 0.044]}
      />
    </group>
  );
}
