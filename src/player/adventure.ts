import { Vector3 } from "three";
import { BUILD_SITE_POSITION } from "../game/constants";
import { useGameStore } from "../game/state/gameStore";
import { gatherRuntime } from "../world/materials/gatherRuntime";
import { playerRuntime } from "./playerRuntime";

export const POND = new Vector3(3, 0.15, 17.8);
export function goBuild() {
  gatherRuntime.walkTo(new Vector3(...BUILD_SITE_POSITION), "build");
}
export function goSkate() {
  if (useGameStore.getState().revealedSegments.some((place) => place.id === "woodland-glade")) {
    gatherRuntime.walkTo(POND, "skate");
  }
}
export function followFriend() {
  const friend = useGameStore.getState().snowPeople.at(-1);
  if (friend) gatherRuntime.walkTo(new Vector3(...friend.personality.destination), "follow");
}
export function spin() {
  playerRuntime.twirl = 1;
}

/** Both skaters share one clock, on opposite sides of the rink. */
export function skatingPose(time: number, opposite: boolean) {
  const a = time * 1.15 + (opposite ? Math.PI : 0);
  return {
    x: POND.x + 1.23 * Math.cos(a),
    z: POND.z + 0.85 * Math.sin(a),
    yaw: Math.atan2(-1.23 * Math.sin(a), 0.85 * Math.cos(a)),
  };
}
