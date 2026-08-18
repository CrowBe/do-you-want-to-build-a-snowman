import { forwardRef } from "react";
import type { Group, Object3D } from "three";
import {
  getFleeceSurface,
  getKnitSurface,
  getWeaveSurface,
} from "../rendering/proceduralTextures";
import { shapes, surfaces } from "../rendering/sharedSurfaces";

/**
 * The child: her geometry, her cloth, and the joints `Player` turns.
 *
 * Three things are deliberate about how this is built.
 *
 * **Everything is one of nine shapes.** Every lump of her — the crown of her
 * head, a mitten, a bobble, a boot toe — is the same unit sphere at a different
 * scale, and the same goes for her limbs, her straps and her trims. A hundred
 * meshes cost eight geometry buffers between them, which is *fewer* than the
 * forty-odd distinct ones she used to carry, so she got considerably more
 * detailed and slightly cheaper at the same time. Scaling a unit sphere by
 * different amounts per axis is also how she gets her soft, squashed, knitted
 * shapes without a modelling package.
 *
 * **Her cloth is textured, and she is the only thing in the village that is.**
 * She is the one object the camera is always close to, so her wool, her fleece
 * trim and her coat cloth carry a colour map and a normal map from
 * `proceduralTextures` — the low sun catching one side of every stitch is what
 * separates a knitted hat from a blue ball. Nothing further away would repay
 * the second texture fetch.
 *
 * **Nothing here animates a material.** `Player` turns the named groups below
 * and never touches a surface, so every material comes from the shared cache
 * and the berry of her coat costs one material for however many meshes wear it.
 *
 * The named groups are the rig, and `collectJoints` is the only supported way
 * to find them: `getObjectByName` walks the whole subtree, and twenty of those
 * per frame is twenty pointless tree walks.
 */

const COLOURS = {
  skin: "#e9ad83",
  skinLight: "#eaa77e",
  skinShade: "#d08f68",
  blush: "#e2726f",
  mouth: "#8a4046",
  hair: "#4d3226",
  hairLight: "#6d4632",
  parka: "#e0566a",
  parkaShade: "#bb3a52",
  parkaDeep: "#992a41",
  fleece: "#fff3dd",
  scarf: "#f6c052",
  scarfDeep: "#dd913a",
  hat: "#2f86a6",
  hatDeep: "#1f6280",
  hatLight: "#7fc6d8",
  trousers: "#2b5573",
  boot: "#173447",
  bootSole: "#0e2434",
  lace: "#dbe6ec",
  pack: "#3b7a62",
  packLight: "#69a87b",
  strap: "#2a5a49",
  buckle: "#f2c86c",
  eyeWhite: "#fffaf1",
  iris: "#1f4763",
  cream: "#fff1d2",
} as const;

/**
 * The eight shapes she is made of. Unit-sized, so a mesh's `scale` is also its
 * dimensions in her own frame, which is what keeps the numbers below readable.
 */
const BALL = shapes.sphere(1, 16, 12);
/** The head alone is worth the extra rings: it is what the eye lands on. */
const HEAD_BALL = shapes.sphere(1, 22, 16);
const BEAD = shapes.sphere(1, 8, 6);
const DOME = shapes.sphere(1, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2);
const SLAB = shapes.box(1, 1, 1);
/** Radius 1, barrel 1 long: scaled to a limb, the caps round its ends off. */
const TUBE = shapes.capsule(1, 1, 6, 10);
/**
 * Two ring sections, and one trick worth knowing: a torus is built in its own
 * XY plane, so scaling **z** thickens the band along its axis without moving
 * its rim. Every trim below is `[radius, radius, howDeepTheBandIs]` — which is
 * how a fleece hem stays flush with the coat above it instead of standing out
 * from it like a tyre.
 */
const HOOP = shapes.torus(1, 0.13, 8, 22);
const THICK_HOOP = shapes.torus(1, 0.26, 8, 20);
/**
 * A band — a hem, a cuff, a boot top — is a short cylinder and not a torus. A
 * torus fat enough to read as fleece also bulges out past whatever it is
 * trimming, which put a tyre round her waist the first time this was built.
 */
const BAND = shapes.cylinder(1, 1, 1, 20);
/** Half a torus: the one arc in her, and it is her smile. */
const ARC = shapes.torus(1, 0.17, 6, 14, Math.PI);

/** The face is drawn on a head this wide; every feature below is measured off it. */
const HEAD_RADIUS = 0.355;
/**
 * The whole head, taken down another 20%: face, hair, plaits and hat together,
 * so every feature keeps its place on the skull. Scaling here rather than
 * reworking `HEAD_RADIUS` is the point — the face is measured off that radius
 * in a hundred places, and the neck joint stays where it is, so she keeps
 * looking from the same height with a smaller head on her shoulders.
 */
const HEAD_SCALE = 0.8;

export interface ChildJoints {
  bob: Object3D;
  hips: Object3D;
  torso: Object3D;
  head: Object3D;
  arms: { left: ArmJoints; right: ArmJoints };
  legs: { left: LegJoints; right: LegJoints };
  eyes: Object3D[];
  /** Everything that hangs off her and arrives a beat late. */
  trailing: Object3D[];
}

interface ArmJoints {
  shoulder: Object3D;
  elbow: Object3D;
}

interface LegJoints {
  hip: Object3D;
  knee: Object3D;
  ankle: Object3D;
}

/**
 * Resolves the rig once, so the frame loop can turn joints by reference.
 *
 * Returns `null` until every joint is present, which is the honest answer while
 * React is still committing the tree — a half-found rig animated anyway is the
 * bug where one arm moves and the other does not.
 */
export function collectJoints(root: Group): ChildJoints | null {
  const found = new Map<string, Object3D>();
  root.traverse((object) => {
    if (object.name) found.set(object.name, object);
  });

  const need = (name: string) => found.get(name);
  const bob = need("bob");
  const hips = need("hips");
  const torso = need("torso");
  const head = need("head");
  const limbs = [
    "left-shoulder", "left-elbow", "right-shoulder", "right-elbow",
    "left-hip", "left-knee", "left-ankle", "right-hip", "right-knee", "right-ankle",
  ].map(need);
  if (!bob || !hips || !torso || !head || limbs.some((joint) => !joint)) return null;

  const [
    leftShoulder, leftElbow, rightShoulder, rightElbow,
    leftHip, leftKnee, leftAnkle, rightHip, rightKnee, rightAnkle,
  ] = limbs as Object3D[];

  return {
    bob,
    hips,
    torso,
    head,
    arms: {
      left: { shoulder: leftShoulder, elbow: leftElbow },
      right: { shoulder: rightShoulder, elbow: rightElbow },
    },
    legs: {
      left: { hip: leftHip, knee: leftKnee, ankle: leftAnkle },
      right: { hip: rightHip, knee: rightKnee, ankle: rightAnkle },
    },
    eyes: ["left-eye", "right-eye"].map(need).filter((eye): eye is Object3D => !!eye),
    trailing: ["scarf-tail", "bobble", "left-plait", "right-plait"]
      .map(need)
      .filter((part): part is Object3D => !!part),
  };
}

/** Her left is -1 and her right is +1 everywhere below. */
const SIDES = [-1, 1] as const;
const sideName = (side: number) => (side < 0 ? "left" : "right");

function Face() {
  const skin = surfaces.standard({ color: COLOURS.skin, roughness: 0.86 });
  const hair = surfaces.standard({ color: COLOURS.hair, roughness: 0.94 });
  const hairLight = surfaces.standard({ color: COLOURS.hairLight, roughness: 0.94 });
  const white = surfaces.standard({ color: COLOURS.eyeWhite, roughness: 0.42 });
  const iris = surfaces.standard({ color: COLOURS.iris, roughness: 0.36 });
  const glint = surfaces.basic({ color: "#ffffff" });

  return (
    <group>
      {/* Skull, with the back of it drawn out a little: a perfect sphere reads
          as a ball with a face painted on it from every angle but the front. */}
      <mesh
        position={[0, 0, 0.01]}
        scale={[HEAD_RADIUS, HEAD_RADIUS * 1.02, HEAD_RADIUS * 1.05]}
        castShadow
        receiveShadow
        geometry={HEAD_BALL}
        material={skin}
      />
      <mesh position={[0, -0.19, 0.02]} scale={[0.23, 0.11, 0.2]} geometry={BALL} material={skin} />

      {SIDES.map((side) => (
        <group key={side} position={[side * 0.335, -0.03, 0.04]}>
          <mesh scale={[0.048, 0.078, 0.058]} geometry={BALL} material={skin} />
          <mesh
            position={[side * 0.01, -0.004, 0.022]}
            scale={[0.028, 0.048, 0.03]}
            geometry={BEAD}
            material={surfaces.standard({ color: COLOURS.skinShade, roughness: 1 })}
          />
        </group>
      ))}

      {SIDES.map((side) => (
        <group key={side}>
          {/* Every feature sits *on* the face rather than in it: the skull is an
              ellipsoid 0.373 deep, so anything nearer the middle than that is
              inside her head and invisible, which is exactly what happened the
              first time these numbers were written. */}
          <group name={`${sideName(side)}-eye`} position={[side * 0.128, 0.028, 0.302]}>
            <mesh scale={[0.062, 0.079, 0.05]} geometry={BALL} material={white} />
            <mesh position={[side * 0.008, -0.004, 0.03]} scale={[0.044, 0.055, 0.036]} geometry={BALL} material={iris} />
            <mesh
              position={[side * 0.008, -0.024, 0.042]}
              scale={[0.026, 0.021, 0.02]}
              geometry={BEAD}
              material={surfaces.standard({ color: "#3f7ea3", roughness: 0.3 })}
            />
            <mesh position={[side * 0.026, 0.031, 0.05]} scale={[0.016, 0.016, 0.013]} geometry={BEAD} material={glint} />
            <mesh position={[side * -0.015, -0.009, 0.052]} scale={[0.008, 0.008, 0.008]} geometry={BEAD} material={glint} />
          </group>
          {/* A dark lash line above the eye does more for the read of a face at
              this distance than any amount of geometry inside it. */}
          <mesh
            position={[side * 0.13, 0.088, 0.3]}
            rotation={[0, 0, side * -0.22]}
            scale={[0.072, 0.015, 0.032]}
            geometry={BALL}
            material={hair}
          />
          {[0.06, -0.05].map((offset) => (
            <mesh
              key={offset}
              position={[side * (0.13 + offset), 0.09, 0.304]}
              rotation={[0, 0, side * (offset > 0 ? -0.85 : -0.15)]}
              scale={[0.026, 0.007, 0.007]}
              geometry={SLAB}
              material={hair}
            />
          ))}
          <mesh
            position={[side * 0.132, 0.138, 0.297]}
            rotation={[0, 0, side * -0.18]}
            scale={[0.085, 0.018, 0.022]}
            geometry={BALL}
            material={hairLight}
          />
          {/* Cheeks, kept translucent so they warm the skin rather than sit on it. */}
          <mesh
            position={[side * 0.212, -0.048, 0.286]}
            scale={[0.062, 0.04, 0.045]}
            geometry={BALL}
            material={surfaces.standard({
              color: COLOURS.blush,
              transparent: true,
              opacity: 0.42,
              roughness: 1,
            })}
          />
          {[0, 1].map((index) => (
            <mesh
              key={index}
              position={[side * (0.175 + index * 0.055), -0.058 + index * 0.03, 0.312 - index * 0.02]}
              scale={[0.011, 0.008, 0.008]}
              geometry={BEAD}
              material={surfaces.standard({ color: COLOURS.skinShade, roughness: 1 })}
            />
          ))}
        </group>
      ))}

      {/* A small round nose, and a smile — an arc, because a filled oval of a
          mouth reads as surprise however it is shaped. */}
      <mesh
        position={[0, -0.03, 0.352]}
        scale={[0.043, 0.038, 0.044]}
        castShadow
        geometry={BALL}
        material={surfaces.standard({ color: COLOURS.skinLight, roughness: 0.86 })}
      />
      <mesh
        position={[0, -0.088, 0.358]}
        rotation={[0.2, 0, Math.PI]}
        scale={[0.075, 0.062, 0.06]}
        geometry={ARC}
        material={surfaces.standard({ color: COLOURS.mouth, roughness: 0.62 })}
      />
    </group>
  );
}

function Hair() {
  const hair = surfaces.standard({ color: COLOURS.hair, roughness: 0.95 });
  const hairLight = surfaces.standard({ color: COLOURS.hairLight, roughness: 0.95 });
  const tie = surfaces.standard({ color: COLOURS.parka, roughness: 0.9 });

  return (
    <group>
      <mesh
        position={[0, 0.04, -0.08]}
        scale={[HEAD_RADIUS * 1.01, HEAD_RADIUS * 1.02, HEAD_RADIUS * 0.98]}
        castShadow
        geometry={BALL}
        material={hair}
      />
      {/* A fringe of separate locks, each a slightly different length, rather
          than one shell: the gaps between them are what read as hair. Each sits
          on the curve of the forehead, which is why its z falls away with x. */}
      {[-0.225, -0.12, -0.01, 0.1, 0.21].map((x, index) => (
        <mesh
          key={x}
          position={[x, 0.168 - Math.abs(index - 2) * 0.014, 0.302 * Math.sqrt(Math.max(0.1, 1 - (x / 0.32) ** 2))]}
          rotation={[0.42, 0, x * 1.1]}
          scale={[0.075, 0.058, 0.075]}
          geometry={BALL}
          material={index % 2 ? hairLight : hair}
        />
      ))}
      {SIDES.map((side) => (
        <mesh
          key={side}
          position={[side * 0.315, -0.02, 0.01]}
          rotation={[0, 0, side * 0.22]}
          scale={[0.07, 0.185, 0.115]}
          geometry={BALL}
          material={hair}
        />
      ))}

      {/* Plaits, off the back of her head so the hat has somewhere to sit, and
          named so they swing a beat behind it. */}
      {SIDES.map((side) => (
        <group key={side} name={`${sideName(side)}-plait`} position={[side * 0.285, -0.075, -0.145]}>
          <mesh scale={[0.055, 0.05, 0.055]} geometry={BEAD} material={tie} />
          {[0, 1, 2].map((index) => (
            <mesh
              key={index}
              position={[side * index * 0.014, -0.085 - index * 0.082, -index * 0.01]}
              rotation={[0, 0, side * (0.3 - index * 0.12)]}
              scale={[0.057 - index * 0.007, 0.053, 0.057 - index * 0.007]}
              castShadow
              geometry={BALL}
              material={index % 2 ? hairLight : hair}
            />
          ))}
          <mesh position={[side * 0.04, -0.305, -0.03]} scale={[0.04, 0.028, 0.04]} geometry={BEAD} material={tie} />
          <mesh position={[side * 0.045, -0.35, -0.034]} scale={[0.033, 0.043, 0.033]} geometry={BEAD} material={hairLight} />
        </group>
      ))}
    </group>
  );
}

function BobbleHat() {
  const knit = getKnitSurface(18);
  const wool = surfaces.standard({ color: COLOURS.hat, roughness: 0.98, ...knit });
  const woolLight = surfaces.standard({ color: COLOURS.hatLight, roughness: 0.98, ...knit });
  const woolDeep = surfaces.standard({ color: COLOURS.hatDeep, roughness: 0.98, ...knit });

  return (
    <group position={[0, 0.245, -0.015]}>
      <mesh scale={[0.368, 0.29, 0.378]} castShadow receiveShadow geometry={DOME} material={wool} />
      {/* The turned-up brim: a band rather than a ring, so it hugs her head
          instead of hovering off it. */}
      <mesh
        position={[0, 0.014, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[0.312, 0.312, 0.46]}
        castShadow
        geometry={THICK_HOOP}
        material={woolLight}
      />
      {Array.from({ length: 14 }, (_, index) => {
        const angle = (index / 14) * Math.PI * 2;
        return (
          <mesh
            key={angle}
            position={[Math.sin(angle) * 0.363, 0.014, Math.cos(angle) * 0.363]}
            rotation={[0, angle, 0]}
            scale={[0.011, 0.062, 0.011]}
            geometry={BEAD}
            material={woolDeep}
          />
        );
      })}
      {/* Two knitted bands up the crown, and the bobble on a named group so it
          can swing with everything else that dangles. */}
      {[0.12, 0.21].map((y) => (
        <mesh
          key={y}
          position={[0, y, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[0.352 - y * 0.72, 0.352 - y * 0.72, 0.6]}
          geometry={HOOP}
          material={woolLight}
        />
      ))}
      <group name="bobble" position={[0, 0.28, 0]}>
        <mesh
          position={[0, 0.08, 0]}
          scale={[0.105, 0.098, 0.105]}
          castShadow
          geometry={BALL}
          material={surfaces.standard({ color: COLOURS.cream, roughness: 1, ...getFleeceSurface() })}
        />
      </group>
    </group>
  );
}

function Coat() {
  const weave = getWeaveSurface();
  const fleece = getFleeceSurface();
  const parka = surfaces.standard({ color: COLOURS.parka, roughness: 0.88, ...weave });
  const parkaShade = surfaces.standard({ color: COLOURS.parkaShade, roughness: 0.9, ...weave });
  const parkaDeep = surfaces.standard({ color: COLOURS.parkaDeep, roughness: 0.92, ...weave });
  const trim = surfaces.standard({ color: COLOURS.fleece, roughness: 1, ...fleece });
  const strap = surfaces.standard({ color: COLOURS.strap, roughness: 0.95 });

  return (
    <group>
      {/* One body, and four puffs over it. The body fills the gaps between them
          — four spheres alone read as a stack of balls from behind — and the
          steps between the puffs are the whole silhouette of a padded coat. */}
      <mesh position={[0, 0.52, 0]} scale={[0.35, 0.29, 0.3]} castShadow geometry={TUBE} material={parkaShade} />
      {[
        { y: 0.26, scale: [0.385, 0.145, 0.335] },
        { y: 0.45, scale: [0.39, 0.15, 0.34] },
        { y: 0.635, scale: [0.375, 0.145, 0.325] },
        { y: 0.8, scale: [0.345, 0.135, 0.3] },
      ].map((puff) => (
        <mesh
          key={puff.y}
          position={[0, puff.y, 0]}
          scale={puff.scale as [number, number, number]}
          castShadow
          receiveShadow
          geometry={BALL}
          material={parka}
        />
      ))}
      {/* The hem, finished with a fleece band flush to the coat above it. */}
      <mesh position={[0, 0.15, 0]} scale={[0.375, 0.115, 0.325]} castShadow geometry={BALL} material={parkaShade} />
      <mesh position={[0, 0.105, 0]} scale={[0.372, 0.078, 0.325]} geometry={BALL} material={trim} />

      {/* The zip, its pull, and the toggles down the front. */}
      <mesh position={[0, 0.5, 0.322]} scale={[0.022, 0.6, 0.018]} geometry={SLAB} material={parkaDeep} />
      <mesh
        position={[0, 0.205, 0.325]}
        scale={[0.017, 0.04, 0.017]}
        geometry={BEAD}
        material={surfaces.standard({ color: COLOURS.buckle, metalness: 0.35, roughness: 0.4 })}
      />
      {[0.32, 0.5, 0.68].map((y) => (
        <mesh
          key={y}
          position={[0.072, y, 0.322]}
          scale={[0.026, 0.026, 0.026]}
          geometry={BEAD}
          material={surfaces.standard({ color: COLOURS.buckle, roughness: 0.55 })}
        />
      ))}
      {/* Pockets. */}
      {SIDES.map((side) => (
        <mesh
          key={side}
          position={[side * 0.225, 0.31, 0.275]}
          rotation={[0, side * -0.35, side * 0.12]}
          scale={[0.115, 0.08, 0.028]}
          geometry={SLAB}
          material={parkaShade}
        />
      ))}
      {/* The backpack's straps, over her shoulders and down her front — which is
          the only part of a pack anybody sees from the front, and the part that
          says she is carrying one at all. */}
      {SIDES.map((side) => (
        <group key={side}>
          <mesh
            position={[side * 0.15, 0.62, 0.288]}
            rotation={[0.05, 0, side * 0.16]}
            scale={[0.05, 0.36, 0.03]}
            geometry={SLAB}
            material={strap}
          />
          <mesh
            position={[side * 0.175, 0.46, 0.295]}
            scale={[0.032, 0.026, 0.022]}
            geometry={BEAD}
            material={surfaces.standard({ color: COLOURS.buckle, metalness: 0.3, roughness: 0.45 })}
          />
        </group>
      ))}

      {/* The hood, folded down at the back of her neck. Small: a hood the size
          of the head it would cover reads as a balloon tied to her back. */}
      <group position={[0, 0.95, -0.245]} rotation={[0.78, 0, 0]}>
        <mesh scale={[0.235, 0.2, 0.165]} castShadow geometry={BALL} material={parkaShade} />
        <mesh
          position={[0, 0.025, 0.095]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[0.205, 0.205, 0.45]}
          geometry={THICK_HOOP}
          material={trim}
        />
      </group>
    </group>
  );
}

function Backpack() {
  const pack = surfaces.standard({ color: COLOURS.pack, roughness: 0.92, ...getWeaveSurface() });
  const packLight = surfaces.standard({ color: COLOURS.packLight, roughness: 0.9 });
  const buckle = surfaces.standard({ color: COLOURS.buckle, metalness: 0.3, roughness: 0.45 });

  return (
    <group position={[0, 0.5, -0.375]}>
      <mesh scale={[0.19, 0.27, 0.115]} castShadow geometry={BALL} material={pack} />
      {/* Flap, buckle, and a bedroll strapped under the bottom of it. */}
      <mesh position={[0, 0.16, -0.02]} scale={[0.192, 0.09, 0.12]} geometry={BALL} material={packLight} />
      <mesh position={[0, 0.04, -0.1]} scale={[0.028, 0.032, 0.02]} geometry={BEAD} material={buckle} />
      <mesh
        position={[0, -0.245, -0.015]}
        rotation={[0, 0, Math.PI / 2]}
        scale={[0.058, 0.17, 0.058]}
        geometry={TUBE}
        material={surfaces.standard({ color: COLOURS.cream, roughness: 1, ...getFleeceSurface() })}
      />
    </group>
  );
}

function Scarf() {
  const knit = getKnitSurface(9);
  const wool = surfaces.standard({ color: COLOURS.scarf, roughness: 0.96, ...knit });
  const woolDeep = surfaces.standard({ color: COLOURS.scarfDeep, roughness: 0.96, ...knit });

  return (
    <group position={[0, 0.96, 0.01]}>
      <mesh
        rotation={[Math.PI / 2, 0, 0]}
        scale={[0.25, 0.25, 0.62]}
        castShadow
        geometry={THICK_HOOP}
        material={wool}
      />
      <mesh position={[0.125, -0.055, 0.215]} scale={[0.085, 0.075, 0.075]} geometry={BALL} material={woolDeep} />
      {/* The tail is a named joint: it swings a beat behind her. */}
      <group name="scarf-tail" position={[0.16, -0.1, 0.205]} rotation={[0.1, 0, -0.1]}>
        <mesh position={[0, -0.22, 0]} scale={[0.08, 0.24, 0.032]} castShadow geometry={SLAB} material={wool} />
        {[-0.11, -0.24, -0.37].map((y) => (
          <mesh key={y} position={[0, y, 0.019]} scale={[0.083, 0.02, 0.008]} geometry={SLAB} material={woolDeep} />
        ))}
        {[-0.048, 0, 0.048].map((x) => (
          <mesh key={x} position={[x, -0.49, 0]} scale={[0.012, 0.05, 0.012]} geometry={SLAB} material={woolDeep} />
        ))}
      </group>
    </group>
  );
}

function Arm({ side }: { side: number }) {
  const weave = getWeaveSurface();
  const parka = surfaces.standard({ color: COLOURS.parka, roughness: 0.88, ...weave });
  const parkaShade = surfaces.standard({ color: COLOURS.parkaShade, roughness: 0.9, ...weave });
  const mitten = surfaces.standard({ color: COLOURS.scarf, roughness: 0.98, ...getKnitSurface(7) });
  const cuff = surfaces.standard({ color: COLOURS.fleece, roughness: 1, ...getFleeceSurface() });

  return (
    <group name={`${sideName(side)}-shoulder`} position={[side * 0.375, 0.84, 0]}>
      {/* The shoulder cap is what stops a swinging arm opening a gap into her coat. */}
      <mesh scale={[0.13, 0.125, 0.13]} castShadow geometry={BALL} material={parkaShade} />
      <mesh
        position={[side * 0.022, -0.17, 0]}
        rotation={[0, 0, side * -0.09]}
        scale={[0.113, 0.115, 0.113]}
        castShadow
        geometry={TUBE}
        material={parka}
      />
      <group name={`${sideName(side)}-elbow`} position={[side * 0.045, -0.33, 0]}>
        <mesh
          position={[0, -0.1, 0]}
          scale={[0.1, 0.095, 0.1]}
          castShadow
          geometry={TUBE}
          material={parkaShade}
        />
        <mesh position={[0, -0.215, 0]} scale={[0.108, 0.045, 0.108]} geometry={BAND} material={cuff} />
        <mesh position={[0, -0.3, 0.012]} scale={[0.105, 0.12, 0.095]} castShadow geometry={BALL} material={mitten} />
        <mesh
          position={[side * 0.09, -0.285, 0.02]}
          rotation={[0, 0, side * -0.5]}
          scale={[0.038, 0.062, 0.04]}
          geometry={BEAD}
          material={mitten}
        />
      </group>
    </group>
  );
}

function Leg({ side }: { side: number }) {
  const trousers = surfaces.standard({ color: COLOURS.trousers, roughness: 0.9, ...getWeaveSurface() });
  const boot = surfaces.standard({ color: COLOURS.boot, roughness: 0.7 });
  const sole = surfaces.standard({ color: COLOURS.bootSole, roughness: 0.85 });
  const cuff = surfaces.standard({ color: COLOURS.fleece, roughness: 1, ...getFleeceSurface() });
  const lace = surfaces.standard({ color: COLOURS.lace, roughness: 0.8 });

  return (
    <group name={`${sideName(side)}-hip`} position={[side * 0.165, -0.02, 0]}>
      <mesh position={[0, -0.13, 0]} scale={[0.132, 0.115, 0.132]} castShadow geometry={TUBE} material={trousers} />
      <group name={`${sideName(side)}-knee`} position={[0, -0.3, 0]}>
        <mesh position={[0, -0.09, 0]} scale={[0.113, 0.085, 0.113]} castShadow geometry={TUBE} material={trousers} />
        {/* Fleece boot top, turned down over the trouser. */}
        <mesh position={[0, -0.163, 0.006]} scale={[0.126, 0.05, 0.132]} geometry={BAND} material={cuff} />
        <group name={`${sideName(side)}-ankle`} position={[0, -0.21, 0]}>
          <mesh position={[0, -0.045, 0.01]} scale={[0.115, 0.075, 0.13]} castShadow geometry={BALL} material={boot} />
          <mesh position={[0, -0.055, 0.12]} scale={[0.105, 0.07, 0.1]} castShadow geometry={BALL} material={boot} />
          <mesh position={[0, -0.1, 0.045]} scale={[0.125, 0.028, 0.165]} geometry={BALL} material={sole} />
          {[-0.03, 0.025].map((y) => (
            <mesh key={y} position={[0, y, 0.105]} rotation={[0, 0, 0.28]} scale={[0.115, 0.012, 0.05]} geometry={SLAB} material={lace} />
          ))}
        </group>
      </group>
    </group>
  );
}

/**
 * Her rig, from the ground up. `Player` owns every rotation on it.
 *
 * `bob` carries the whole body so her feet rise and fall with her; `hips` and
 * `torso` sit at the same height and turn against each other; the lean lives on
 * `torso` so that it pivots at her waist rather than tipping her legs over.
 */
export const ChildModel = forwardRef<Group>(function ChildModel(_, ref) {
  const trousers = surfaces.standard({ color: COLOURS.trousers, roughness: 0.9, ...getWeaveSurface() });

  return (
    <group ref={ref}>
      <group name="bob">
        <group name="hips" position={[0, 0.62, 0]}>
          <mesh position={[0, -0.03, 0]} scale={[0.2, 0.13, 0.17]} castShadow geometry={BALL} material={trousers} />
          {SIDES.map((side) => (
            <Leg key={side} side={side} />
          ))}
        </group>

        <group name="torso" position={[0, 0.62, 0]}>
          <Coat />
          <Backpack />
          <Scarf />
          {SIDES.map((side) => (
            <Arm key={side} side={side} />
          ))}

          <group name="head" position={[0, 1.3, 0]} scale={HEAD_SCALE}>
            <Face />
            <Hair />
            <BobbleHat />
          </group>
        </group>
      </group>
    </group>
  );
});
