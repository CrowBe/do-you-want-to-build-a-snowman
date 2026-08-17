import { forwardRef } from "react";
import type { Group } from "three";
import { shapes, surfaces } from "../rendering/sharedSurfaces";

const COLOURS = {
  skin: "#d99a70",
  skinLight: "#efb58a",
  cheek: "#e77d78",
  hair: "#5c3829",
  parka: "#df4f63",
  parkaDark: "#b93850",
  scarf: "#f4bd4f",
  scarfDark: "#d78b35",
  hat: "#247b9b",
  hatLight: "#5eb2c7",
  trousers: "#244c68",
  boots: "#173449",
  backpack: "#39745e",
  backpackLight: "#65a476",
} as const;

/**
 * The child's layered geometry and named articulation points. Nothing here
 * animates a material — `Player` turns the named groups — so every surface comes
 * from the shared cache, and the wools and mittens she shares with the snow
 * friends and the treasures cost one material between them.
 */
export const ChildModel = forwardRef<Group>(function ChildModel(_, ref) {
  const parkaDark = surfaces.standard({ color: COLOURS.parkaDark, roughness: 0.92 });
  const hair = surfaces.standard({ color: COLOURS.hair, roughness: 1 });
  const skin = surfaces.standard({ color: COLOURS.skin, roughness: 0.92 });
  const hatLight = surfaces.standard({ color: COLOURS.hatLight, roughness: 1 });
  const scarf = surfaces.standard({ color: COLOURS.scarf, roughness: 0.94 });
  const scarfDark = surfaces.standard({ color: COLOURS.scarfDark, roughness: 1 });
  const mitten = surfaces.standard({ color: COLOURS.scarf, roughness: 0.96 });

  return (
    <group ref={ref}>
      <group name="body-bob">
        <mesh position={[0, 1.06, -0.12]} scale={[1.08, 1.05, 0.85]} castShadow geometry={shapes.sphere(0.42, 16, 12)} material={parkaDark} />
        <mesh
          position={[0, 1.15, 0]}
          castShadow
          geometry={shapes.capsule(0.37, 0.57, 8, 14)}
          material={surfaces.standard({ color: COLOURS.parka, roughness: 0.82 })}
        />
        <mesh
          position={[0, 0.76, 0]}
          scale={[1.04, 0.4, 0.92]}
          castShadow
          geometry={shapes.sphere(0.4, 14, 9)}
          material={surfaces.standard({ color: COLOURS.parkaDark, roughness: 0.86 })}
        />
        {[0.93, 1.16, 1.39].map((y, index) => (
          <mesh
            key={y}
            position={[0, y, 0.01]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[1, 1, 0.78]}
            castShadow
            geometry={shapes.torus(0.365 - index * 0.012, 0.013, 5, 22)}
            material={surfaces.standard({ color: COLOURS.parkaDark, roughness: 0.96 })}
          />
        ))}

        <mesh
          position={[0, 1.17, 0.365]}
          castShadow
          geometry={shapes.box(0.034, 0.62, 0.022)}
          material={surfaces.standard({ color: "#ffe8bc", roughness: 0.7 })}
        />
        {[0.94, 1.18, 1.42].map((y) => (
          <mesh
            key={y}
            position={[0.075, y, 0.38]}
            castShadow
            geometry={shapes.sphere(0.032, 8, 6)}
            material={surfaces.standard({ color: "#f7d27d", roughness: 0.55 })}
          />
        ))}
        {[-1, 1].map((side) => (
          <mesh
            key={side}
            position={[side * 0.225, 0.98, 0.34]}
            rotation={[0, 0, side * -0.16]}
            castShadow
            geometry={shapes.box(0.24, 0.18, 0.055)}
            material={surfaces.standard({ color: COLOURS.parkaDark, roughness: 0.9 })}
          />
        ))}

        <group position={[0, 1.77, -0.1]}>
          <mesh
            scale={[1.12, 1.08, 0.78]}
            castShadow
            geometry={shapes.sphere(0.43, 16, 12)}
            material={surfaces.standard({ color: COLOURS.parkaDark, roughness: 0.9 })}
          />
          <mesh
            position={[0, 0.01, 0.29]}
            castShadow
            geometry={shapes.torus(0.34, 0.045, 8, 20)}
            material={surfaces.standard({ color: "#f4c86c", roughness: 1 })}
          />
        </group>

        <mesh position={[0, 1.88, 0.015]} castShadow geometry={shapes.sphere(0.345, 20, 15)} material={skin} />
        <mesh position={[0, 1.94, -0.205]} scale={[1, 0.94, 0.48]} castShadow geometry={shapes.sphere(0.35, 16, 12)} material={hair} />
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.335, 1.88, 0]}>
            <mesh scale={[0.55, 0.75, 0.45]} castShadow geometry={shapes.sphere(0.12, 10, 8)} material={skin} />
            <mesh
              position={[0, 0, 0.045]}
              scale={[0.42, 0.55, 0.2]}
              geometry={shapes.sphere(0.09, 8, 6)}
              material={surfaces.standard({ color: COLOURS.skinLight, roughness: 1 })}
            />
          </group>
        ))}

        {[-0.22, -0.08, 0.08, 0.22].map((x, index) => (
          <mesh
            key={x}
            position={[x, 2.12 + (index % 2) * 0.025, 0.09]}
            scale={[1, 0.82, 0.8]}
            castShadow
            geometry={shapes.sphere(0.105, 10, 7)}
            material={hair}
          />
        ))}

        {[-1, 1].map((side) => (
          <group key={side}>
            <mesh
              position={[side * 0.115, 1.96, 0.31]}
              scale={[0.88, 1.12, 0.32]}
              geometry={shapes.sphere(0.064, 12, 8)}
              material={surfaces.standard({ color: "#fff8eb", roughness: 0.68 })}
            />
            <mesh
              position={[side * 0.118, 1.96, 0.352]}
              scale={[0.78, 1, 0.32]}
              geometry={shapes.sphere(0.041, 10, 7)}
              material={surfaces.standard({ color: "#17334d", roughness: 0.55 })}
            />
            <mesh
              position={[side * 0.11, 1.976, 0.377]}
              geometry={shapes.sphere(0.009, 6, 4)}
              material={surfaces.basic({ color: "#ffffff" })}
            />
            <mesh
              position={[side * 0.12, 2.025, 0.31]}
              rotation={[0, 0, side * -0.1]}
              geometry={shapes.box(0.1, 0.018, 0.018)}
              material={hair}
            />
            <mesh
              position={[side * 0.205, 1.86, 0.3]}
              scale={[1.4, 0.72, 0.3]}
              geometry={shapes.sphere(0.065, 10, 7)}
              material={surfaces.standard({ color: COLOURS.cheek, transparent: true, opacity: 0.62, roughness: 1 })}
            />
          </group>
        ))}
        <mesh
          position={[0, 1.9, 0.35]}
          scale={[0.75, 0.9, 0.65]}
          castShadow
          geometry={shapes.sphere(0.075, 10, 7)}
          material={surfaces.standard({ color: COLOURS.skinLight, roughness: 0.9 })}
        />
        <mesh
          position={[0, 1.8, 0.341]}
          rotation={[0, 0, Math.PI]}
          geometry={shapes.torus(0.075, 0.014, 6, 12, Math.PI)}
          material={surfaces.standard({ color: "#8e4c49", roughness: 0.8 })}
        />

        <group position={[0, 2.16, 0]}>
          <mesh
            castShadow
            geometry={shapes.sphere(0.385, 18, 11, 0, Math.PI * 2, 0, Math.PI / 2)}
            material={surfaces.standard({ color: COLOURS.hat, roughness: 0.94 })}
          />
          <mesh position={[0, 0.015, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow geometry={shapes.torus(0.315, 0.065, 7, 20)} material={hatLight} />
          {[0.13, 0.24].map((y) => (
            <mesh
              key={y}
              position={[0, y, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={[1, 1, 0.95]}
              geometry={shapes.torus(0.27 - y * 0.22, 0.012, 5, 18)}
              material={hatLight}
            />
          ))}
          {[-0.22, -0.11, 0, 0.11, 0.22].map((x, index) => (
            <mesh
              key={x}
              position={[x, 0.2 + (2 - Math.abs(index - 2)) * 0.018, 0.29 - Math.abs(x) * 0.32]}
              rotation={[0.08, 0, x * -0.55]}
              geometry={shapes.capsule(0.012, 0.19 - Math.abs(x) * 0.24, 4, 6)}
              material={hatLight}
            />
          ))}
          <mesh
            position={[0, 0.39, 0]}
            castShadow
            geometry={shapes.sphere(0.105, 12, 8)}
            material={surfaces.standard({ color: "#fff1d2", roughness: 1 })}
          />
        </group>

        <group position={[0, 1.59, 0.01]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow geometry={shapes.torus(0.31, 0.075, 8, 20)} material={scarf} />
          <mesh
            position={[0.22, -0.15, 0.31]}
            castShadow
            geometry={shapes.sphere(0.09, 10, 7)}
            material={surfaces.standard({ color: COLOURS.scarfDark, roughness: 0.9 })}
          />
          <group name="scarf-tail" position={[0.24, -0.42, 0.29]} rotation={[0.06, 0, -0.08]}>
            <mesh castShadow geometry={shapes.box(0.15, 0.55, 0.065)} material={scarf} />
            {[-0.12, 0.02, 0.16].map((y) => (
              <mesh key={y} position={[0, y, 0.038]} geometry={shapes.box(0.155, 0.025, 0.012)} material={scarfDark} />
            ))}
            {[-0.045, 0, 0.045].map((x) => (
              <mesh key={x} position={[x, -0.3, 0]} castShadow geometry={shapes.box(0.024, 0.1, 0.05)} material={scarfDark} />
            ))}
          </group>
        </group>

        <group position={[0, 1.13, -0.39]}>
          <mesh
            castShadow
            geometry={shapes.box(0.52, 0.65, 0.22)}
            material={surfaces.standard({ color: COLOURS.backpack, roughness: 0.9 })}
          />
          <mesh
            position={[0, 0.13, -0.135]}
            scale={[1, 0.52, 0.35]}
            castShadow
            geometry={shapes.sphere(0.24, 12, 8)}
            material={surfaces.standard({ color: COLOURS.backpackLight, roughness: 0.88 })}
          />
          <mesh
            position={[0, -0.12, -0.13]}
            geometry={shapes.sphere(0.045, 8, 6)}
            material={surfaces.standard({ color: "#f7ca64", metalness: 0.15, roughness: 0.5 })}
          />
          {[-1, 1].map((side) => (
            <mesh
              key={side}
              position={[side * 0.18, 0, 0.13]}
              rotation={[0.05, 0, side * 0.08]}
              castShadow
              geometry={shapes.box(0.045, 0.61, 0.045)}
              material={surfaces.standard({ color: "#275c49", roughness: 0.96 })}
            />
          ))}
        </group>
      </group>

      {([-1, 1] as const).map((side) => (
        <group key={side} name={side < 0 ? "left-arm" : "right-arm"} position={[side * 0.41, 1.44, 0]}>
          <mesh
            position={[side * 0.11, -0.22, 0]}
            rotation={[0, 0, side * -0.22]}
            castShadow
            geometry={shapes.capsule(0.12, 0.38, 6, 10)}
            material={surfaces.standard({ color: COLOURS.parka, roughness: 0.86 })}
          />
          <mesh position={[side * 0.2, -0.51, 0.025]} scale={[0.9, 1.05, 0.8]} castShadow geometry={shapes.sphere(0.145, 12, 8)} material={mitten} />
          <mesh
            position={[side * 0.275, -0.48, 0.04]}
            scale={[0.7, 0.5, 0.55]}
            rotation={[0, 0, side * -0.45]}
            castShadow
            geometry={shapes.sphere(0.1, 10, 7)}
            material={mitten}
          />
        </group>
      ))}

      {([-1, 1] as const).map((side) => (
        <group key={side} name={side < 0 ? "left-leg" : "right-leg"} position={[side * 0.18, 0.61, 0]}>
          <mesh
            position={[0, -0.11, 0]}
            castShadow
            geometry={shapes.capsule(0.14, 0.28, 6, 9)}
            material={surfaces.standard({ color: COLOURS.trousers, roughness: 0.84 })}
          />
          <mesh
            position={[0, -0.36, 0.105]}
            castShadow
            geometry={shapes.box(0.29, 0.22, 0.45)}
            material={surfaces.standard({ color: COLOURS.boots, roughness: 0.76 })}
          />
          {[-0.055, 0.02, 0.095].map((y) => (
            <mesh
              key={y}
              position={[0, -0.33 + y, 0.337]}
              rotation={[0, 0, 0.3]}
              geometry={shapes.box(0.22, 0.018, 0.012)}
              material={surfaces.standard({ color: "#7590a0", roughness: 0.8 })}
            />
          ))}
          <mesh
            position={[0, -0.45, 0.2]}
            scale={[1, 0.4, 1]}
            castShadow
            geometry={shapes.sphere(0.15, 10, 7)}
            material={surfaces.standard({ color: "#102838", roughness: 0.8 })}
          />
        </group>
      ))}
    </group>
  );
});
