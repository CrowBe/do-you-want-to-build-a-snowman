import { useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3 } from "three";
import { ChaseCamera, inputController, shapes, surfaces } from "../engine";
import { BUILD_SITE_POSITION, WORLD_FLOOR_HALF_SIZE } from "../game/constants";
import { useGameStore } from "../game/state/gameStore";
import { POND, spin } from "../player/adventure";
import { playerRuntime } from "../player/playerRuntime";
import { gatherRuntime } from "../world/materials/gatherRuntime";
import { VILLAGE_CAMERA } from "./villageStage";

const aim = new Vector3();
const eye = new Vector3();

function CloseUp({ scene }: { scene: "skating" | "reveal" | "shore" }) {
  useFrame(({ camera, size }, delta) => {
    const portrait = size.width < size.height;
    inputController.consumeCameraInput();
    if (scene === "reveal") {
      aim.set(...BUILD_SITE_POSITION).y = 1;
      eye.copy(aim);
      eye.z -= portrait ? 6.1 : 4.3;
      eye.x += 2.05;
      eye.y += 1.7;
    } else {
      // Look across the pond towards the lodge, clear of the entrance lanterns.
      const shore = scene === "shore";
      aim.copy(POND);
      if (shore) aim.x -= 1.65;
      aim.y = 0.62;
      eye.copy(aim);
      eye.y = portrait ? 6.3 : 3.8;
      if (shore) {
        eye.x += portrait ? 8.8 : 5.6;
        eye.z += 2;
      } else {
        eye.x += portrait ? 4.2 : 2.8;
        eye.z += portrait ? 8.2 : 5.1;
      }
    }
    camera.position.lerp(eye, 1 - Math.exp(-4 * delta));
    camera.lookAt(aim);
    playerRuntime.cameraYaw = Math.atan2(camera.position.x - aim.x, camera.position.z - aim.z);
  });
  return null;
}

export function AdventureCamera() {
  const mode = useGameStore((state) => state.mode);
  const open = useGameStore((state) => state.revealedSegments.some((s) => s.id === "woodland-glade"));
  const [shore, setShore] = useState(false);
  useFrame(() => {
    const { x, z } = playerRuntime.position;
    const atPond = open && z > 15.8 && z < 19.5 && x > -1 && x < 4.6;
    if (atPond !== shore) setShore(atPond);
  });
  if (mode === "skating" || mode === "reveal") return <CloseUp scene={mode} />;
  if (shore) return <CloseUp scene="shore" />;
  return <ChaseCamera target={playerRuntime} profile={VILLAGE_CAMERA} />;
}

export function TapSnow() {
  return (
    <mesh
      position={[0, -0.04, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      geometry={shapes.plane(WORLD_FLOOR_HALF_SIZE * 2, WORLD_FLOOR_HALF_SIZE * 2)}
      material={surfaces.basic({ transparent: true, opacity: 0, depthWrite: false })}
      onClick={(event) => {
        if (event.delta > 14) return;
        const mode = useGameStore.getState().mode;
        if (mode === "skating") spin();
        if (mode === "exploring") gatherRuntime.walkTo(event.point);
      }}
    />
  );
}
