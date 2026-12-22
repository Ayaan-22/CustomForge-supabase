import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { PCStage } from "@/components/forge/pc-stage";
import { isWorkshopRoute } from "@/components/forge/workshop";
import { buildPower } from "@/lib/compatibility";
import {
  entries,
  starterBuilds,
  reviewBuild,
  asList,
  saveRig,
  readLibrary,
  partChecks,
  buildCost,
  verifiedParts,
} from "@/lib/build-planner";
import type { Product } from "@/lib/types";
import type { Build } from "@/lib/forge-store";
function part(category: string, specs: Record<string, string> = {}): Product {
  return {
    id: category,
    name: category,
    sku: category,
    category,
    brand: "Shop",
    originalPrice: 120,
    finalPrice: 100,
    availability: "In Stock",
    images: [],
    ratings: { average: 4, totalReviews: 1 },
    stock: 2,
    description: "",
    specifications: Object.entries(specs).map(([key, value]) => ({
      key,
      value,
    })),
  };
}
const build: Build = {
  CPU: part("CPU", { Socket: "AM5", TDP: "100 W" }),
  Motherboard: part("Motherboard", {
    Socket: "AM5",
    Memory: "DDR5",
    "Form factor": "Micro ATX",
    "Storage interfaces": "NVMe, SATA",
  }),
  GPU: part("GPU", { Power: "200 W", Length: "250 mm" }),
  RAM: part("RAM", { Type: "DDR5" }),
  Storage: part("Storage", { Interface: "NVMe" }),
  Cooler: part("Cooling", { Sockets: "AM5" }),
  "Power Supply": part("PSU", { Output: "550 W" }),
  Case: part("Case", {
    "Max GPU length": "280 mm",
    "Motherboard support": "ATX, mATX",
  }),
};
const products = entries(build).map((e) => e.product);
const rig = { name: "Test rig", parts: build };
describe("Workshop PC builder", () => {
  it("provides a keyboard-accessible hotspot for every slot", () => {
    expect(isWorkshopRoute("/pc-builder")).toBe(true);
    const html = renderToStaticMarkup(
      <PCStage
        build={{}}
        map
        setMap={() => {}}
        highlight={() => {}}
        pick={() => {}}
        image="/workshop/prebuilt.webp"
      />,
    );
    expect(html.match(/aria-label="Choose /g)).toHaveLength(8);
    expect(html).toContain("Choose power supply");
  });
  it("checks only published fit information and leaves incomplete data unverified", () => {
    expect(reviewBuild(build).map((c) => c.state)).toEqual(
      Array(7).fill("pass"),
    );
    expect(buildPower(build)).toEqual({ draw: 400, psu: 550, estimate: 500 });
    expect(buildPower({ GPU: build.GPU }).draw).toBe(0);
    const incompatible = part("Case", { "Motherboard support": "Mini ITX" });
    expect(partChecks(build, "Case", incompatible).map((c) => c.state)).toEqual(
      ["unknown", "conflict"],
    );
    expect(partChecks(build, "Storage", part("Storage"))[0].state).toBe(
      "unknown",
    );
    expect(
      partChecks(
        build,
        "Case",
        part("Case", { "Motherboard support": "ITX and other sizes" }),
      ).every((c) => c.state === "unknown"),
    ).toBe(true);
  });
  it("uses the selected discounted price including free components", () => {
    expect(buildCost(build)).toBe(800);
    expect(buildCost({ CPU: { ...products[0], finalPrice: 0 } })).toBe(0);
    expect(asList(rig)).toContain("Total $800.00");
  });
  it("creates distinct suggestions from available parts without inventing missing slots", () => {
    expect(starterBuilds([])).toEqual([]);
    expect(starterBuilds(products)).toHaveLength(1);
    const incompatible = {
      ...part("Motherboard", { Socket: "LGA 1700" }),
      id: "other",
      finalPrice: 60,
    };
    const alternatives = starterBuilds([
      ...products.filter((p) => p.category !== "Storage"),
      incompatible,
      { ...part("Storage"), stock: 0 },
      { ...part("GPU"), id: "premium", finalPrice: 900 },
    ]);
    expect(alternatives).toHaveLength(2);
    for (const result of alternatives) {
      expect(result.parts.Storage).toBeUndefined();
      expect(result.parts.Motherboard?.id).toBe("Motherboard");
      expect(result.parts.Cooler?.category).toBe("Cooling");
      expect(result.parts["Power Supply"]?.category).toBe("PSU");
      expect(
        reviewBuild(result.parts).some((c) => c.state === "conflict"),
      ).toBe(false);
    }
  });
  it("matches refreshed products by ID and stops for missing, recategorized and unavailable parts", () => {
    expect(verifiedParts(build, [...products].reverse()).issue).toBeNull();
    for (const first of [
      { stock: 0 },
      { category: "Case" },
      { id: "missing" },
      { isActive: false },
    ]) {
      expect(() =>
        verifiedParts(build, [
          { ...products[0], ...first },
          ...products.slice(1),
        ]),
      ).toThrow("unavailable");
    }
  });
  it("requires another review when prices offset one another or specs change", () => {
    const repriced = products.map((p, i) => ({
      ...p,
      finalPrice: i === 0 ? 95 : i === 1 ? 105 : 100,
    }));
    expect(verifiedParts(build, repriced).issue).toContain("Prices changed");
    expect(
      verifiedParts(build, [
        part("CPU", { Socket: "LGA 1700" }),
        ...products.slice(1),
      ]).issue,
    ).toContain("conflict");
    expect(
      verifiedParts(build, [part("CPU"), ...products.slice(1)]).issue,
    ).toContain("Compatibility data changed");
  });
  it("round trips incomplete builds, ignores invalid slots and allows updating a full library", () => {
    const partial = { name: "draft", parts: { CPU: products[0] } };
    expect(
      readLibrary(
        JSON.stringify([
          partial,
          { name: "bad", parts: { CPU: part("Case") } },
        ]),
      ),
    ).toEqual([partial]);
    const saved = Array.from({ length: 8 }, (_, i) => ({
      ...rig,
      name: "Rig " + i,
    }));
    expect(() => saveRig(saved, rig)).toThrow("eight");
    expect(saveRig(saved, { ...partial, name: "rig 2" })).toHaveLength(8);
  });
});
