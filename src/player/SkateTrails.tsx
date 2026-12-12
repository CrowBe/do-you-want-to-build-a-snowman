import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { shapes, surfaces } from "../engine";
import { skatingPose } from "./adventure";
import { playerRuntime } from "./playerRuntime";

const flakes = Array.from({ length: 20 }, (_, i) => i);
const gold = surfaces.basic({ color: "#ffda65" });
const frost = surfaces.basic({ color: "#efffff" });

/** Independent glints trace the last second of each skater's path. A spin
 * sends the glints up in a fountain, then they settle back onto the ice. */
export function SkateTrails() {
  const trails = useRef<Group>(null);
  useFrame(() => {
    const { skatingTime, twirl } = playerRuntime;
    trails.current?.children.forEach((flake, i) => {
      const lag = (i % 10) / 10;
      const pose = skatingPose(skatingTime - lag - 0.1, i >= 10);
      const jump = Math.sin(twirl * Math.PI);
      const size = (1 - lag) * (0.04 + jump * 0.05);
      flake.position.set(
        pose.x + jump * Math.cos(i * 4) * 0.45,
        0.18 + jump * (0.6 + Math.sin(i * 9) * 0.4 + lag),
        pose.z + jump * Math.sin(i * 4) * 0.45,
      );
      flake.scale.set(size, size * (1 + jump * 2), size);
      flake.rotation.y = skatingTime * 3;
    });
  });
  return (
    <group ref={trails}>
      {flakes.map((i) => (
        <mesh key={i} geometry={shapes.octahedron(1, 0)} material={i < 10 ? frost : gold} />
      ))}
    </group>
  );
}
