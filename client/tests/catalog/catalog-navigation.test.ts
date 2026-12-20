import { describe, expect, it } from "vitest";
import {
  catalogPageNumbers,
  changeCatalogSearch,
  resetCatalog,
  selectCollection,
} from "@/lib/catalog-navigation";

describe("workshop catalog navigation", () => {
  const params = new URLSearchParams(
    "q=keyboard&sort=-rating&page=5&discounted=true&minPrice=80&category=Keyboard",
  );
  it("keeps filters and restarts pagination when searching", () => {
    const next = changeCatalogSearch(params, "  K & M  ");
    expect(Object.fromEntries(next)).toMatchObject({
      q: "K & M",
      page: "1",
      sort: "-rating",
      category: "Keyboard",
      minPrice: "80",
    });
    expect(changeCatalogSearch(next, "").has("q")).toBe(false);
    expect(params.get("page")).toBe("5");
  });
  it("distinguishes resetting filters from clearing a search", () => {
    expect(Object.fromEntries(resetCatalog(params))).toEqual({
      q: "keyboard",
      sort: "-rating",
      page: "1",
    });
    expect(Object.fromEntries(resetCatalog(params, true))).toEqual({
      sort: "-rating",
      page: "1",
    });
  });
  it("switches collections without stale budgets, search or categories", () => {
    expect(Object.fromEntries(selectCollection(params, "Components"))).toEqual({
      collection: "Components",
      sort: "-rating",
      page: "1",
    });
    expect(selectCollection(params, "Prebuilt PCs").get("category")).toBe(
      "Prebuilt PCs",
    );
    expect(selectCollection(params, "On sale").get("discounted")).toBe("true");
  });
  it("keeps numbered pagination bounded at both ends", () => {
    expect(catalogPageNumbers(1, 3)).toEqual([1, 2, 3]);
    expect(catalogPageNumbers(7, 20)).toEqual([5, 6, 7, 8, 9]);
    expect(catalogPageNumbers(20, 20)).toEqual([16, 17, 18, 19, 20]);
  });
});
