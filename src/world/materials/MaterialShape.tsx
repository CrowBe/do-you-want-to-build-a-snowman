import type { MaterialModel, Vec3 } from "../../game/types";
import { shapes, surfaces } from "../../rendering/sharedSurfaces";

interface MaterialShapeProps {
  model: MaterialModel;
  color: string;
  accent: string;
  /**
   * `"rest"` is `"pickup"` with every decorative tilt removed, so `restPoses`
   * can lay the model down against a known-neutral orientation.
   */
  context?: "pickup" | "rest" | "nose" | "arm" | "headwear" | "accessory";
  side?: "left" | "right";
}

/**
 * Every treasure is built from `shapes` and `surfaces`, so the shapes here cost
 * a few dozen materials between them rather than fifty-eight per definition. Two of a kind lying in the snow now share every surface they have
 * in common, and so do the ones a finished snow friend is wearing.
 */

function BranchShape({ color, accent, small = false }: { color: string; accent: string; small?: boolean }) {
  const length = small ? 0.62 : 0.88;
  return (
    <group>
      <mesh
        castShadow
        geometry={shapes.cylinder(small ? 0.032 : 0.045, small ? 0.047 : 0.065, length, 8)}
        material={surfaces.standard({ color, roughness: 1 })}
      />
      {[
        [-0.13, 0.13, 0.72],
        [0.14, 0.27, -0.66],
        [-0.09, -0.22, 0.54],
      ].map(([x, y, angle], index) => (
        <group key={index} position={[x, y * (small ? 0.72 : 1), 0]} rotation={[0, 0, angle]}>
          <mesh
            position={[0, 0.1, 0]}
            castShadow
            geometry={shapes.cylinder(0.018, 0.028, small ? 0.2 : 0.28, 7)}
            material={surfaces.standard({ color: index === 1 ? accent : color, roughness: 1 })}
          />
          <mesh
            position={[0, small ? 0.22 : 0.27, 0]}
            scale={[0.7, 1, 0.7]}
            castShadow
            geometry={shapes.dodecahedron(small ? 0.025 : 0.035, 0)}
            material={surfaces.standard({ color: accent, roughness: 0.92 })}
          />
        </group>
      ))}
    </group>
  );
}

function Carrot({ color, accent, nose }: { color: string; accent: string; nose: boolean }) {
  return (
    <group rotation={[Math.PI / 2, 0, 0]} scale={nose ? 0.7 : 0.9}>
      <mesh castShadow geometry={shapes.cone(0.13, 0.72, 12)} material={surfaces.standard({ color, roughness: 0.82 })} />
      {[-0.18, 0.02, 0.19].map((y, index) => (
        <mesh
          key={y}
          position={[0, y, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          geometry={shapes.torus(0.075 - index * 0.014, 0.009, 4, 12, Math.PI * 1.25)}
          material={surfaces.standard({ color: "#c9682d", roughness: 0.94 })}
        />
      ))}
      {[-0.42, 0, 0.42].map((angle, index) => (
        <mesh
          key={angle}
          position={[Math.sin(angle) * 0.06, -0.44, 0]}
          rotation={[0, 0, angle]}
          castShadow
          geometry={shapes.cone(0.055, 0.3 - index * 0.025, 7)}
          material={surfaces.standard({ color: index === 1 ? "#66a858" : accent, roughness: 0.96 })}
        />
      ))}
    </group>
  );
}

function PineCone({ color, accent, nose }: { color: string; accent: string; nose: boolean }) {
  return (
    <group rotation={nose ? [Math.PI / 2, 0, 0] : [0, 0, 0]} scale={nose ? 0.5 : 0.82}>
      <mesh
        scale={[0.86, 1.22, 0.86]}
        castShadow
        geometry={shapes.dodecahedron(0.24, 1)}
        material={surfaces.standard({ color, roughness: 1 })}
      />
      {[-0.23, -0.08, 0.08, 0.23].flatMap((y, row) =>
        Array.from({ length: row % 2 ? 5 : 4 }, (_, index) => {
          const angle = (index / (row % 2 ? 5 : 4)) * Math.PI * 2 + row * 0.42;
          return (
            <mesh
              key={`${row}-${index}`}
              position={[Math.cos(angle) * 0.2, y, Math.sin(angle) * 0.2]}
              rotation={[0, -angle, Math.PI]}
              scale={[0.72, 1, 0.5]}
              castShadow
              geometry={shapes.cone(0.065, 0.13, 6)}
              material={surfaces.standard({ color: row % 2 ? accent : "#a87348", roughness: 1 })}
            />
          );
        }),
      )}
    </group>
  );
}

function Broom({ color, accent }: { color: string; accent: string }) {
  return (
    <group>
      <mesh
        position={[0, 0.08, 0]}
        castShadow
        geometry={shapes.cylinder(0.035, 0.045, 1.08, 9)}
        material={surfaces.standard({ color: accent, roughness: 0.92 })}
      />
      <mesh
        position={[0, -0.43, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
        geometry={shapes.torus(0.12, 0.025, 5, 14)}
        material={surfaces.standard({ color: "#9e6635", roughness: 0.95 })}
      />
      {[-0.13, -0.085, -0.04, 0, 0.04, 0.085, 0.13].map((x, index) => (
        <mesh
          key={x}
          position={[x, -0.66, (index % 2) * 0.025 - 0.012]}
          rotation={[0, 0, x * -1.1]}
          castShadow
          geometry={shapes.cone(0.035, 0.48 - Math.abs(index - 3) * 0.025, 6)}
          material={surfaces.standard({ color: index % 2 ? color : "#e4b366", roughness: 1 })}
        />
      ))}
    </group>
  );
}

function WoodenSpoon({ color, accent }: { color: string; accent: string }) {
  return (
    <group>
      <mesh
        position={[0, -0.05, 0]}
        castShadow
        geometry={shapes.cylinder(0.032, 0.044, 0.88, 9)}
        material={surfaces.standard({ color, roughness: 0.82 })}
      />
      <mesh
        position={[0, 0.5, 0]}
        scale={[0.72, 1, 0.34]}
        castShadow
        geometry={shapes.sphere(0.18, 14, 10)}
        material={surfaces.standard({ color: accent, roughness: 0.78 })}
      />
      <mesh
        position={[0, 0.515, 0.058]}
        scale={[0.6, 0.82, 0.12]}
        geometry={shapes.sphere(0.145, 12, 8)}
        material={surfaces.standard({ color: "#603e2c", roughness: 0.88 })}
      />
      {[0.12, 0.28].map((y) => (
        <mesh
          key={y}
          position={[0, y, 0.035]}
          rotation={[0, 0, 0.35]}
          geometry={shapes.box(0.05, 0.014, 0.012)}
          material={surfaces.standard({ color: "#d6a06b", roughness: 0.94 })}
        />
      ))}
    </group>
  );
}

function WoolHat({ color, accent }: { color: string; accent: string }) {
  return (
    <group>
      <mesh
        position={[0, 0.04, 0]}
        castShadow
        geometry={shapes.sphere(0.37, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2)}
        material={surfaces.standard({ color, roughness: 0.98 })}
      />
      <mesh
        position={[0, 0.06, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
        geometry={shapes.torus(0.3, 0.075, 8, 22)}
        material={surfaces.standard({ color: accent, roughness: 1 })}
      />
      {[0.14, 0.23, 0.31].map((y, index) => (
        <mesh
          key={y}
          position={[0, y, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          geometry={shapes.torus(0.25 - index * 0.045, 0.012, 5, 18)}
          material={surfaces.standard({ color: "#b7364d", roughness: 1 })}
        />
      ))}
      <group position={[0, 0.43, 0]}>
        {[[0, 0, 0], [0.045, 0.02, 0], [-0.035, 0.025, 0.03]].map((position, index) => (
          <mesh
            key={index}
            position={position as [number, number, number]}
            castShadow
            geometry={shapes.dodecahedron(0.085, 1)}
            material={surfaces.standard({ color: index ? "#fff7e7" : accent, roughness: 1 })}
          />
        ))}
      </group>
    </group>
  );
}

function Bucket({ color, accent }: { color: string; accent: string }) {
  return (
    <group>
      <mesh
        castShadow
        geometry={shapes.cylinder(0.31, 0.4, 0.54, 16)}
        material={surfaces.standard({ color, metalness: 0.12, roughness: 0.55 })}
      />
      {[-0.28, 0.28].map((y) => (
        <mesh
          key={y}
          position={[0, y, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          castShadow
          geometry={shapes.torus(y > 0 ? 0.31 : 0.4, 0.03, 6, 20)}
          material={surfaces.standard({ color: accent, metalness: 0.2, roughness: 0.48 })}
        />
      ))}
      <mesh
        position={[0, 0.29, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={shapes.circle(0.285, 18)}
        material={surfaces.standard({ color: "#3777a7", metalness: 0.1, roughness: 0.6 })}
      />
      <mesh
        position={[0, 0.04, 0]}
        castShadow
        geometry={shapes.torus(0.44, 0.022, 6, 24, Math.PI)}
        material={surfaces.standard({ color: "#637d8d", metalness: 0.5, roughness: 0.36 })}
      />
      <mesh
        position={[0, -0.02, 0.405]}
        geometry={shapes.box(0.22, 0.12, 0.025)}
        material={surfaces.standard({ color: "#78b5dc", roughness: 0.62 })}
      />
    </group>
  );
}

function Saucepan({ color, accent }: { color: string; accent: string }) {
  return (
    <group>
      <mesh
        castShadow
        geometry={shapes.cylinder(0.36, 0.33, 0.34, 18)}
        material={surfaces.standard({ color, metalness: 0.38, roughness: 0.38 })}
      />
      <mesh
        position={[0, 0.18, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={shapes.circle(0.315, 18)}
        material={surfaces.standard({ color: "#2f3d49", metalness: 0.18, roughness: 0.5 })}
      />
      <mesh
        position={[0, 0.18, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
        geometry={shapes.torus(0.35, 0.028, 6, 22)}
        material={surfaces.standard({ color: accent, metalness: 0.5, roughness: 0.3 })}
      />
      <mesh
        position={[0.58, 0.04, 0]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow
        geometry={shapes.cylinder(0.045, 0.065, 0.78, 9)}
        material={surfaces.standard({ color: "#344857", metalness: 0.22, roughness: 0.46 })}
      />
      <mesh
        position={[0.97, 0.04, 0]}
        scale={[1.2, 0.75, 0.9]}
        castShadow
        geometry={shapes.sphere(0.07, 10, 7)}
        material={surfaces.standard({ color: accent, metalness: 0.25, roughness: 0.4 })}
      />
    </group>
  );
}

function Scarf({ color, accent }: { color: string; accent: string }) {
  return (
    <group>
      <mesh
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
        geometry={shapes.torus(0.37, 0.075, 9, 24)}
        material={surfaces.standard({ color, roughness: 0.96 })}
      />
      {[[0.25, -0.39, -0.1], [0.05, -0.45, 0.12]].map(([x, y, rotation], index) => (
        <group key={index} position={[x, y, 0.02 + index * 0.02]} rotation={[0, 0, rotation]}>
          <mesh
            castShadow
            geometry={shapes.box(0.17, index ? 0.62 : 0.72, 0.07)}
            material={surfaces.standard({ color: index ? accent : color, roughness: 0.97 })}
          />
          {[-0.18, 0, 0.18].map((stripe) => (
            <mesh
              key={stripe}
              position={[0, stripe, 0.04]}
              geometry={shapes.box(0.175, 0.025, 0.012)}
              material={surfaces.standard({ color: index ? color : accent, roughness: 1 })}
            />
          ))}
          {[-0.055, 0, 0.055].map((fringe) => (
            <mesh
              key={fringe}
              position={[fringe, index ? -0.36 : -0.41, 0]}
              castShadow
              geometry={shapes.box(0.022, 0.12, 0.045)}
              material={surfaces.standard({ color: index ? color : accent, roughness: 1 })}
            />
          ))}
        </group>
      ))}
    </group>
  );
}

function Buttons({ color, accent }: { color: string; accent: string }) {
  return (
    <group>
      {[-0.23, 0, 0.23].map((y, index) => (
        <group key={y} position={[0, y, 0]}>
          <mesh
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
            geometry={shapes.cylinder(0.092, 0.092, 0.05, 16)}
            material={surfaces.standard({ color: index === 1 ? accent : color, metalness: 0.12, roughness: 0.56 })}
          />
          {[-1, 1].flatMap((x) => [-1, 1].map((hole) => (
            <mesh
              key={`${x}-${hole}`}
              position={[x * 0.027, hole * 0.027, 0.031]}
              geometry={shapes.sphere(0.009, 6, 4)}
              material={surfaces.basic({ color: "#d9edf3" })}
            />
          )))}
        </group>
      ))}
    </group>
  );
}

function Bells({ color, accent }: { color: string; accent: string }) {
  return (
    <group>
      {[[-0.16, 0.14, -0.12], [0.16, 0.1, 0.12], [0, -0.16, 0]].map(([x, y, rotation], index) => (
        <group key={index} position={[x, y, 0]} rotation={[0, 0, rotation]}>
          <mesh
            scale={[1, 0.9, 0.82]}
            castShadow
            geometry={shapes.sphere(0.13, 14, 10)}
            material={surfaces.standard({ color: index === 1 ? accent : color, metalness: 0.48, roughness: 0.34 })}
          />
          <mesh
            position={[0, -0.09, 0.085]}
            rotation={[Math.PI / 2, 0, 0]}
            geometry={shapes.torus(0.065, 0.012, 5, 14)}
            material={surfaces.standard({ color: "#7b4b31", metalness: 0.2, roughness: 0.5 })}
          />
          <mesh
            position={[0, 0.12, 0]}
            castShadow
            geometry={shapes.torus(0.04, 0.012, 5, 12)}
            material={surfaces.standard({ color: "#e8d7a8", metalness: 0.4, roughness: 0.38 })}
          />
        </group>
      ))}
      <mesh
        position={[0, 0.32, -0.015]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow
        geometry={shapes.torus(0.18, 0.025, 6, 18, Math.PI)}
        material={surfaces.standard({ color: "#5f8a69", roughness: 0.9 })}
      />
    </group>
  );
}

function WinterFlowers({ color, accent }: { color: string; accent: string }) {
  const flowers: Array<[number, number, number]> = [[-0.13, 0.12, -0.08], [0.12, 0.18, 0.08], [0, 0.32, 0]];
  return (
    <group>
      {flowers.map(([x, y, rotation], flower) => (
        <group key={flower} position={[x, y, flower * 0.018]} rotation={[0, 0, rotation]}>
          <mesh
            position={[0, -0.27, -0.02]}
            castShadow
            geometry={shapes.cylinder(0.014, 0.018, 0.5, 7)}
            material={surfaces.standard({ color: "#4f8a5f", roughness: 1 })}
          />
          {[0, 1, 2, 3, 4, 5].map((petal) => {
            const angle = (petal / 6) * Math.PI * 2;
            return (
              <mesh
                key={petal}
                position={[Math.cos(angle) * 0.09, Math.sin(angle) * 0.09, 0]}
                scale={[1.5, 0.72, 0.52]}
                rotation={[0, 0, angle]}
                castShadow
                geometry={shapes.sphere(0.065, 9, 6)}
                material={surfaces.standard({ color: flower === 1 ? "#b781c4" : color, roughness: 0.88 })}
              />
            );
          })}
          <mesh
            position={[0, 0, 0.035]}
            castShadow
            geometry={shapes.sphere(0.052, 9, 6)}
            material={surfaces.standard({ color: accent, roughness: 0.7 })}
          />
        </group>
      ))}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * 0.13, -0.16, 0]}
          rotation={[0, 0, side * 0.7]}
          scale={[1.6, 0.65, 0.55]}
          castShadow
          geometry={shapes.sphere(0.075, 8, 6)}
          material={surfaces.standard({ color: "#65a36c", roughness: 0.96 })}
        />
      ))}
    </group>
  );
}

/** Bleached, sea-worn wood: smooth where a branch is knobbly, and grey-blue. */
function Driftwood({ color, accent }: { color: string; accent: string }) {
  return (
    <group>
      <mesh
        rotation={[0, 0, 0.12]}
        castShadow
        geometry={shapes.capsule(0.055, 0.62, 5, 10)}
        material={surfaces.standard({ color, roughness: 0.72 })}
      />
      <mesh
        position={[0.06, 0.34, 0]}
        rotation={[0, 0, -0.5]}
        castShadow
        geometry={shapes.capsule(0.042, 0.3, 4, 8)}
        material={surfaces.standard({ color, roughness: 0.7 })}
      />
      <mesh
        position={[-0.08, -0.3, 0.02]}
        rotation={[0, 0, 0.62]}
        castShadow
        geometry={shapes.capsule(0.038, 0.24, 4, 8)}
        material={surfaces.standard({ color: "#c9c3b6", roughness: 0.68 })}
      />
      {/* Grain worn into hollows, and a barnacle that came along for the ride. */}
      {[-0.18, 0.04, 0.22].map((y, index) => (
        <mesh
          key={y}
          position={[0.045, y, 0]}
          rotation={[0, 0, 0.4 + index * 0.2]}
          scale={[1, 0.5, 0.6]}
          geometry={shapes.torus(0.052, 0.008, 4, 10)}
          material={surfaces.standard({ color: "#9d968a", roughness: 0.9 })}
        />
      ))}
      <mesh
        position={[-0.055, 0.12, 0.04]}
        scale={[1, 0.62, 1]}
        castShadow
        geometry={shapes.cone(0.045, 0.06, 7)}
        material={surfaces.standard({ color: accent, roughness: 0.85 })}
      />
    </group>
  );
}

/** A fat mug of cocoa, marshmallow and all, that somehow never goes cold. */
function CocoaMug({ color, accent }: { color: string; accent: string }) {
  return (
    <group>
      <mesh
        castShadow
        geometry={shapes.cylinder(0.32, 0.28, 0.46, 18)}
        material={surfaces.standard({ color, roughness: 0.62 })}
      />
      <mesh
        position={[0, 0.23, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
        geometry={shapes.torus(0.31, 0.028, 8, 22)}
        material={surfaces.standard({ color: "#fdf6ec", roughness: 0.55 })}
      />
      <mesh
        position={[0, 0.2, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={shapes.circle(0.29, 20)}
        material={surfaces.standard({ color: accent, roughness: 0.45 })}
      />
      {/* Marshmallows bobbing on the top. */}
      {[[-0.1, 0.06], [0.09, -0.04], [0.02, 0.13]].map(([x, z], index) => (
        <mesh
          key={index}
          position={[x, 0.22, z]}
          rotation={[0, index * 0.6, 0]}
          castShadow
          geometry={shapes.cylinder(0.07, 0.07, 0.07, 10)}
          material={surfaces.standard({ color: "#fffaf2", roughness: 0.85 })}
        />
      ))}
      <mesh
        position={[0.38, 0.02, 0]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow
        geometry={shapes.torus(0.14, 0.035, 7, 16, Math.PI * 1.2)}
        material={surfaces.standard({ color, roughness: 0.62 })}
      />
      {/* A painted band, because everything in the hollow is somebody's. */}
      <mesh
        position={[0, -0.08, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        geometry={shapes.torus(0.3, 0.022, 6, 20)}
        material={surfaces.standard({ color: "#c4694a", roughness: 0.7 })}
      />
    </group>
  );
}

/** A paper star lantern, still faintly lit from wherever it fell. */
function StarLantern({ color, accent }: { color: string; accent: string }) {
  return (
    <group>
      {[0, 1].map((index) => (
        <mesh
          key={index}
          rotation={[0, 0, index * Math.PI / 2]}
          castShadow
          geometry={shapes.octahedron(0.3, 0)}
          material={surfaces.standard({
            color,
            emissive: color,
            emissiveIntensity: 1.5,
            roughness: 0.42,
            flatShading: true,
            transparent: true,
            opacity: 0.94,
          })}
        />
      ))}
      <mesh
        scale={0.42}
        geometry={shapes.sphere(0.3, 10, 8)}
        material={surfaces.standard({ color: accent, emissive: accent, emissiveIntensity: 2.4, roughness: 0.3 })}
      />
      {/* Hanging loop and a wisp of ribbon. */}
      <mesh
        position={[0, 0.34, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
        geometry={shapes.torus(0.05, 0.012, 5, 12)}
        material={surfaces.standard({ color: "#cbbb97", roughness: 0.9 })}
      />
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * 0.06, -0.36, 0]}
          rotation={[0, 0, side * 0.28]}
          castShadow
          geometry={shapes.box(0.035, 0.24, 0.012)}
          material={surfaces.standard({ color: accent, roughness: 0.92 })}
        />
      ))}
    </group>
  );
}

/**
 * A spare slat off a toboggan, rope still knotted through it. Long and flat,
 * which makes it read as an arm from across the square.
 */
function TobogganSlat({ color, accent }: { color: string; accent: string }) {
  return (
    <group>
      <mesh
        castShadow
        geometry={shapes.box(0.15, 0.92, 0.045)}
        material={surfaces.standard({ color, roughness: 0.9 })}
      />
      {/* The curl at the front end, in two short steps rather than a bend. */}
      <mesh
        position={[0, 0.5, 0.035]}
        rotation={[0.5, 0, 0]}
        castShadow
        geometry={shapes.box(0.15, 0.18, 0.045)}
        material={surfaces.standard({ color, roughness: 0.9 })}
      />
      {[-0.26, 0.06].map((y) => (
        <mesh
          key={y}
          position={[0, y, -0.04]}
          castShadow
          geometry={shapes.box(0.19, 0.05, 0.05)}
          material={surfaces.standard({ color: "#7d5738", roughness: 0.96 })}
        />
      ))}
      <mesh
        position={[0, -0.42, 0.01]}
        rotation={[Math.PI / 2, 0, 0.3]}
        castShadow
        geometry={shapes.torus(0.08, 0.018, 5, 12)}
        material={surfaces.standard({ color: accent, roughness: 1 })}
      />
    </group>
  );
}

/** A loop of orchard greenery with berries wound through it. */
function OrchardGarland({ color, accent }: { color: string; accent: string }) {
  const leaves = Array.from({ length: 9 }, (_, index) => (index / 9) * Math.PI * 2);
  return (
    <group>
      <mesh
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
        geometry={shapes.torus(0.24, 0.028, 5, 18)}
        material={surfaces.standard({ color: "#6d5a44", roughness: 1 })}
      />
      {leaves.map((angle, index) => (
        <group key={angle} position={[Math.cos(angle) * 0.24, Math.sin(angle) * 0.24, 0]} rotation={[0, 0, angle]}>
          <mesh
            scale={[1.5, 0.6, 0.5]}
            castShadow
            geometry={shapes.sphere(0.075, 8, 6)}
            material={surfaces.standard({ color: index % 3 ? color : "#5f8f60", roughness: 0.94 })}
          />
          {index % 3 === 1 ? (
            <mesh
              position={[0.03, 0.05, 0.03]}
              castShadow
              geometry={shapes.sphere(0.033, 7, 5)}
              material={surfaces.standard({ color: accent, roughness: 0.6 })}
            />
          ) : null}
        </group>
      ))}
    </group>
  );
}

/** A prize rosette off the workshop wall: pleated ribbon and two tails. */
function RibbonRosette({ color, accent }: { color: string; accent: string }) {
  const pleats = Array.from({ length: 10 }, (_, index) => (index / 10) * Math.PI * 2);
  return (
    <group>
      {pleats.map((angle, index) => (
        <mesh
          key={angle}
          position={[Math.cos(angle) * 0.13, Math.sin(angle) * 0.13, 0]}
          rotation={[Math.PI / 2, 0, angle]}
          scale={[1, 1, 0.5]}
          castShadow
          geometry={shapes.cone(0.075, 0.16, 5)}
          material={surfaces.standard({ color: index % 2 ? color : accent, roughness: 0.82 })}
        />
      ))}
      <mesh
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
        geometry={shapes.cylinder(0.1, 0.1, 0.05, 14)}
        material={surfaces.standard({ color, roughness: 0.7 })}
      />
      <mesh
        position={[0, 0, 0.04]}
        rotation={[Math.PI / 2, 0, 0]}
        geometry={shapes.cylinder(0.05, 0.05, 0.03, 12)}
        material={surfaces.standard({ color: accent, metalness: 0.3, roughness: 0.4 })}
      />
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * 0.075, -0.26, -0.01]}
          rotation={[0, 0, side * 0.24]}
          castShadow
          geometry={shapes.box(0.09, 0.34, 0.02)}
          material={surfaces.standard({ color, roughness: 0.85 })}
        />
      ))}
    </group>
  );
}

export function MaterialShape({ model, color, accent, context = "pickup", side = "right" }: MaterialShapeProps) {
  const direction = side === "left" ? -1 : 1;
  const armRotation: Vec3 = [0, 0, direction * -1.14];
  const resting = context === "rest";

  if (model === "carrot") return <Carrot color={color} accent={accent} nose={context === "nose"} />;
  if (model === "pineCone") return <PineCone color={color} accent={accent} nose={context === "nose"} />;
  if (model === "littleStick") return <group rotation={context === "nose" ? [Math.PI / 2, 0, 0] : [0, 0, 0]} scale={context === "nose" ? 0.52 : 0.78}><BranchShape color={color} accent={accent} small /></group>;
  if (model === "branch") return <group rotation={context === "arm" ? [...armRotation] : [0, 0, 0]} scale={context === "arm" ? 1.02 : 0.78}><BranchShape color={color} accent={accent} /></group>;
  if (model === "driftwood") return <group rotation={context === "arm" ? [...armRotation] : [0, 0, 0]} scale={context === "arm" ? 1.06 : 0.82}><Driftwood color={color} accent={accent} /></group>;
  if (model === "broom") return <group rotation={context === "arm" ? [...armRotation] : resting ? [0, 0, 0] : [0, 0, -0.35]} scale={context === "arm" ? 0.94 : 0.72}><group rotation={[0, 0, context === "arm" ? Math.PI : 0]}><Broom color={color} accent={accent} /></group></group>;
  if (model === "woodenSpoon") return <group rotation={context === "arm" ? [...armRotation] : resting ? [0, 0, 0] : [0, 0, 0.5]} scale={context === "arm" ? 0.96 : 0.72}><WoodenSpoon color={color} accent={accent} /></group>;
  if (model === "woolHat") return <group scale={context === "headwear" ? 1.03 : 0.68}><WoolHat color={color} accent={accent} /></group>;
  if (model === "bucket") return <group scale={context === "headwear" ? 0.94 : 0.62}><Bucket color={color} accent={accent} /></group>;
  if (model === "saucepan") return <group scale={context === "headwear" ? 0.9 : 0.61}><Saucepan color={color} accent={accent} /></group>;
  if (model === "cocoaMug") return <group scale={context === "headwear" ? 1.02 : 0.7} rotation={context === "headwear" ? [0, 0, Math.PI] : [0, 0, 0]}><CocoaMug color={color} accent={accent} /></group>;
  if (model === "scarf") return <group scale={context === "accessory" ? 0.9 : 0.7}><Scarf color={color} accent={accent} /></group>;
  if (model === "buttons") return <group scale={context === "accessory" ? 0.92 : 0.72}><Buttons color={color} accent={accent} /></group>;
  if (model === "bells") return <group scale={context === "accessory" ? 0.95 : 0.72}><Bells color={color} accent={accent} /></group>;
  if (model === "starLantern") return <group scale={context === "accessory" ? 0.86 : 0.7}><StarLantern color={color} accent={accent} /></group>;
  if (model === "tobogganSlat") return <group rotation={context === "arm" ? [...armRotation] : [0, 0, 0]} scale={context === "arm" ? 1 : 0.8}><TobogganSlat color={color} accent={accent} /></group>;
  if (model === "orchardGarland") return <group scale={context === "accessory" ? 0.94 : 0.74}><OrchardGarland color={color} accent={accent} /></group>;
  if (model === "ribbonRosette") return <group scale={context === "accessory" ? 0.95 : 0.75}><RibbonRosette color={color} accent={accent} /></group>;
  return <group scale={context === "accessory" ? 0.92 : 0.7}><WinterFlowers color={color} accent={accent} /></group>;
}
