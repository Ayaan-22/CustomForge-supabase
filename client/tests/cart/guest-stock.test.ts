import { beforeEach, describe, expect, it, vi } from "vitest";
import { useCartStore } from "@/lib/cart-store";
import type { Product } from "@/lib/types";

vi.hoisted(() => {
  vi.stubGlobal("localStorage", { getItem: () => null, setItem: vi.fn() });
});

const card: Product = {
  id: "card", name: "Graphics card", sku: "GPU", brand: "Test",
  category: "GPU", images: [], description: "", ratings: { average: 0, totalReviews: 0 },
  stock: 1, availability: "In Stock", originalPrice: 100,
};
const cart = useCartStore.getState;

describe("guest cart inventory", () => {
  beforeEach(() => useCartStore.setState({ items: [] }));
  it("checks current state even when two callers hold the same snapshot", () => {
    const { add, update } = cart();
    add(card, 1);
    expect(() => add(card, 1)).toThrow();
    expect(() => update(card.id, 2)).toThrow();
    expect(cart().items).toEqual([{ id: card.id, quantity: 1, product: card }]);
    update(card.id, 0);
    expect(cart().items).toEqual([]);
  });
  it("allows separate products and enforces the per-product cap", () => {
    cart().add(card, 1);
    const other = { ...card, id: "other", stock: 20 };
    cart().add(other, 9);
    cart().add(other, 1);
    expect(() => cart().add(other, 1)).toThrow();
    expect(cart().items.map(line => line.quantity)).toEqual([1, 10]);
  });
  it.each([{ stock: 0 }, { isActive: false }, { availability: "Out of Stock" as const }])(
    "rejects unavailable items %o before inserting a row", change => {
      expect(() => cart().add({ ...card, ...change }, 1)).toThrow();
      expect(cart().items).toEqual([]);
    },
  );
});
