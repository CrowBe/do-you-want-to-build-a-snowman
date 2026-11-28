import { createContext, useContext, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { Euler, Quaternion, Vector3, type Object3D } from "three";
import { createColliderSet, makeBox, type ColliderSet, type PhysicsProfile } from "./collision";
import type { Vec3 } from "./types";

interface PhysicsContext {
  colliders: ColliderSet;
  profile: PhysicsProfile;
}

const Context = createContext<PhysicsContext | null>(null);

/**
 * The physical part of a scene. Only some of a scene belongs in it: colliders
 * and characters do, ground decoration and atmosphere do not, and a game says
 * which by where it nests them.
 */
export function PhysicsWorld({ profile, children }: { profile: PhysicsProfile; children: ReactNode }) {
  const value = useMemo(() => ({ colliders: createColliderSet(), profile }), [profile]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function usePhysics(): PhysicsContext {
  const value = useContext(Context);
  if (!value) throw new Error("usePhysics needs a <PhysicsWorld> above it.");
  return value;
}

const worldPosition = new Vector3();
const worldQuaternion = new Quaternion();
const worldScale = new Vector3();
const euler = new Euler(0, 0, 0, "YXZ");

/**
 * A fixed box, placed like any other object: by its own `position` and
 * `rotation` inside whatever groups hold it. It is measured once, in world
 * space, when it mounts — a collider is fixed, and one inside something that
 * moves would be a bug rather than a feature.
 */
export function BoxCollider({
  args,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: {
  /** Half extents, as the box is described everywhere else in the harness. */
  args: Vec3;
  position?: Vec3;
  rotation?: Vec3;
}) {
  const { colliders } = usePhysics();
  const anchor = useRef<Object3D>(null);
  const [hx, hy, hz] = args;
  const [px, py, pz] = position;
  const [rx, ry, rz] = rotation;

  useLayoutEffect(() => {
    const object = anchor.current;
    if (!object) return;
    object.updateWorldMatrix(true, false);
    object.matrixWorld.decompose(worldPosition, worldQuaternion, worldScale);
    euler.setFromQuaternion(worldQuaternion);
    if (Math.abs(euler.x) > 1e-3 || Math.abs(euler.z) > 1e-3) {
      throw new Error("BoxCollider only turns about Y; a tilted box would be a slope.");
    }
    return colliders.add(
      makeBox(
        [worldPosition.x, worldPosition.y, worldPosition.z],
        [hx * worldScale.x, hy * worldScale.y, hz * worldScale.z],
        euler.y,
      ),
    );
  }, [colliders, hx, hy, hz, px, py, pz, rx, ry, rz]);

  return <object3D ref={anchor} position={[px, py, pz]} rotation={[rx, ry, rz]} />;
}
