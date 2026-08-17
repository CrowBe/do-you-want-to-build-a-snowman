import { describe, expect, it } from "vitest";
import { BackSide, DoubleSide, AdditiveBlending, Texture } from "three";
import { shapes, surfaces } from "./sharedSurfaces";

/**
 * The cache is only safe while two different surfaces can never collapse into
 * one. A parameter left out of the key does not fail loudly — it renders the
 * wrong thing — so every parameter gets a case here.
 *
 * A parameter *added* to a call without being added to the defaults table is
 * caught earlier, by the compiler: the options are `Partial<typeof DEFAULTS>`,
 * so an unknown property is an excess-property error at the call site.
 */

describe("shared materials", () => {
  it("hands the same material back for the same description", () => {
    const snow = { color: "#eef4f9", roughness: 1 };
    expect(surfaces.standard(snow)).toBe(surfaces.standard({ ...snow }));
    // Written in the other order, and with a default spelled out explicitly.
    expect(surfaces.standard(snow)).toBe(surfaces.standard({ roughness: 1, color: "#eef4f9", metalness: 0 }));
  });

  it("does not share across any parameter that changes how a surface looks", () => {
    const base = surfaces.standard({ color: "#eef4f9", roughness: 1 });
    const variations = [
      { color: "#eef4f8", roughness: 1 },
      { color: "#eef4f9", roughness: 0.98 },
      { color: "#eef4f9", roughness: 1, metalness: 0.4 },
      { color: "#eef4f9", roughness: 1, emissive: "#ff9a4d" },
      { color: "#eef4f9", roughness: 1, emissiveIntensity: 2.1 },
      { color: "#eef4f9", roughness: 1, transparent: true, opacity: 0.5 },
      { color: "#eef4f9", roughness: 1, flatShading: true },
      { color: "#eef4f9", roughness: 1, wireframe: true },
      { color: "#eef4f9", roughness: 1, depthWrite: false },
      { color: "#eef4f9", roughness: 1, fog: false },
      { color: "#eef4f9", roughness: 1, toneMapped: false },
      { color: "#eef4f9", roughness: 1, side: DoubleSide },
      { color: "#eef4f9", roughness: 1, map: new Texture() },
    ];

    const seen = new Set([base]);
    for (const variation of variations) {
      const material = surfaces.standard(variation);
      expect(seen.has(material), `shared with an earlier surface: ${JSON.stringify(variation)}`).toBe(false);
      seen.add(material);
    }
  });

  it("carries the values it was asked for", () => {
    const lamp = surfaces.standard({
      color: "#f4bd4f",
      emissive: "#f4bd4f",
      emissiveIntensity: 2.1,
      roughness: 0.4,
    });
    expect(lamp.color.getHexString()).toBe("f4bd4f");
    expect(lamp.emissive.getHexString()).toBe("f4bd4f");
    expect(lamp.emissiveIntensity).toBeCloseTo(2.1);
    expect(lamp.roughness).toBeCloseTo(0.4);
    // Left unsaid, so it has to come out as three.js's own default.
    expect(lamp.metalness).toBe(0);
    expect(lamp.transparent).toBe(false);
  });

  it("keeps opacity 0 and transparent false rather than falling back to a default", () => {
    const invisible = surfaces.basic({ transparent: true, opacity: 0, depthWrite: false });
    expect(invisible.opacity).toBe(0);
    expect(surfaces.basic({ transparent: false }).transparent).toBe(false);
  });

  it("separates the three kinds of material and keys each on its own parameters", () => {
    const texture = new Texture();
    expect(surfaces.basic({ color: "#ffffff", side: BackSide, map: texture }))
      .not.toBe(surfaces.basic({ color: "#ffffff", side: DoubleSide, map: texture }));
    expect(surfaces.sprite({ map: texture, blending: AdditiveBlending }))
      .not.toBe(surfaces.sprite({ map: texture }));
    expect(surfaces.sprite({ color: "#ffcf82", map: texture }))
      .toBe(surfaces.sprite({ map: texture, color: "#ffcf82" }));
  });
});

describe("shared geometries", () => {
  it("hands the same geometry back for the same arguments", () => {
    expect(shapes.box(3.1, 0.14, 1.35)).toBe(shapes.box(3.1, 0.14, 1.35));
    expect(shapes.sphere(1, 12, 8)).toBe(shapes.sphere(1, 12, 8));
  });

  it("separates geometries that differ in any argument, including segment counts", () => {
    expect(shapes.box(3.1, 0.14, 1.35)).not.toBe(shapes.box(3.1, 0.14, 1.36));
    // Segment counts change the buffer, so they cannot be collapsed either.
    expect(shapes.sphere(1, 12, 8)).not.toBe(shapes.sphere(1, 14, 8));
    // Partial spheres and cones take further arguments past the segment counts.
    expect(shapes.sphere(1.05, 18, 12)).not.toBe(shapes.sphere(1.05, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2));
  });

  it("keeps each kind of shape apart", () => {
    expect(shapes.cone(1, 2, 8).type).toBe("ConeGeometry");
    expect(shapes.cylinder(1, 1, 2, 8).type).toBe("CylinderGeometry");
    expect(shapes.dodecahedron(1, 0)).not.toBe(shapes.icosahedron(1, 0));
  });
});
