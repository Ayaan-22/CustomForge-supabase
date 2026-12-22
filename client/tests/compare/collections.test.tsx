import { afterEach, describe, it, expect, vi } from "vitest";
import { comparisonRows, comparisonGroups } from "@/lib/product-comparison";
import { rememberView, recentProducts } from "@/lib/recent-products";
import { isWorkshopRoute } from "@/components/forge/workshop";
import type { Product } from "@/lib/types";

const gpu: Product = {
  id: "gpu",
  name: "Card",
  sku: "sku",
  category: "GPU",
  brand: "Brand",
  availability: "In Stock",
  images: [],
  description: "",
  ratings: { average: 4.6, totalReviews: 10 },
  originalPrice: 100,
  finalPrice: 90,
  specifications: [
    { key: "VRAM", value: "16GB" },
    { key: "Board power", value: "250 W" },
  ],
};
afterEach(() => {
  vi.unstubAllGlobals();
});
describe("Workshop collections", () => {
  it("uses the storefront shell for both collection pages", () => {
    expect(isWorkshopRoute("/wishlist")).toBe(true);
    expect(isWorkshopRoute("/compare")).toBe(true);
  });
  it("preserves every published row when grouping power and GPU specifications", () => {
    const rows = comparisonRows([
      gpu,
      {
        ...gpu,
        category: "CPU",
        specifications: [{ key: "Socket", value: "AM5" }],
      },
    ]);
    const grouped = comparisonGroups(rows);
    expect([...grouped.values()].flat()).toHaveLength(rows.length);
    expect(grouped.get("Power")?.[0].cells[0].text).toBe("250 W");
    expect(grouped.get("Graphics & memory")?.[0].cells[0].text).toBe("16GB");
    expect(grouped.get("Product details")?.[0].cells[1].text).toBe("AM5");
  });
  it("includes savings for free items without assuming an unavailable product has a price", () => {
    const rows = comparisonRows([gpu, { ...gpu, finalPrice: 0 }, undefined]);
    const saved = rows.find((r) => r.key === "savings");
    expect(saved?.cells.map((c) => c.text)).toEqual([
      "$10.00",
      "$100.00",
      "Not listed",
    ]);
    expect(saved?.different).toBe(true);
  });
  it("compares only the current pair on small screens", () => {
    const selected = [gpu, gpu, { ...gpu, finalPrice: 78 }];
    const differences = (i: number) =>
      comparisonRows(selected.slice(i, i + 2))
        .filter((r) => r.different)
        .map((r) => r.key);
    expect(differences(0)).toEqual([]);
    expect(differences(1)).toEqual(["price", "savings"]);
  });
  it("keeps eight unique recent IDs in visit order", () => {
    let stored = "";
    vi.stubGlobal("sessionStorage", {
      getItem: () => stored,
      setItem: (_: string, v: string) => {
        stored = v;
      },
    });
    for (let i = 0; i < 10; i++) rememberView(String(i));
    rememberView("4");
    expect(recentProducts()).toEqual(["4", "9", "8", "7", "6", "5", "3", "2"]);
    stored = JSON.stringify(["one", null, {}, "one", "ignored/path"]);
    expect(recentProducts()).toEqual(["one"]);
  });
  it("does not require storage access to view product details", () => {
    vi.stubGlobal("sessionStorage", {
      getItem: () => {
        throw Error("blocked");
      },
      setItem: () => {
        throw Error("blocked");
      },
    });
    expect(() => rememberView("gpu")).not.toThrow();
    expect(recentProducts()).toEqual([]);
  });
});
