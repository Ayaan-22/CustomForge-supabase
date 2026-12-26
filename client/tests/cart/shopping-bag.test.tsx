import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import CartPage from "@/app/cart/page";
import { MiniCart } from "@/components/forge/mini-cart";
import { isWorkshopRoute } from "@/components/forge/workshop";
import {
  cartLine,
  cartSpecifications,
  cartStockState,
} from "@/lib/cart-presentation";
import { bagSuggestions } from "@/lib/product-depth";
import type { Product } from "@/lib/types";

const { readCart, readAuth } = vi.hoisted(() => ({
  readCart: vi.fn(),
  readAuth: vi.fn(),
}));
vi.mock("@/hooks/use-cart", () => ({ useCart: readCart }));
vi.mock("@/lib/auth-context", () => ({ useAuth: readAuth }));
vi.mock("@/hooks/use-wishlist", () => ({
  useIsInWishlist: () => false,
  useToggleWishlist: () => ({}),
}));

const card: Product = {
  id: "a",
  name: "Triple fan GPU",
  brand: "Forge",
  category: "GPU",
  sku: "G",
  originalPrice: 629,
  finalPrice: 549,
  stock: 8,
  availability: "In Stock",
  description: "",
  images: ["/workshop/gpu.webp"],
  ratings: { average: 4, totalReviews: 5 },
};
const item = { id: card.id, product: card, quantity: 2 };
const totals = {
  subtotal: 1060,
  discount: 30,
  shipping: 0,
  tax: 103,
  total: 1133,
  finalPrice: 1030,
  coupon: { code: "SAVE" },
  couponError: null,
  items: [{ product: card, quantity: 2, unitPrice: 530, lineTotal: 1060 }],
};
function render(overrides: Record<string, unknown> = {}, signed = false) {
  readCart.mockReturnValue({
    items: [item],
    count: 2,
    subtotal: signed ? totals.subtotal : 1098,
    isPending: () => false,
    ...overrides,
  });
  readAuth.mockReturnValue({
    isAuthenticated: signed,
    isEmailVerified: signed,
    user: signed ? { id: "buyer" } : null,
  });
  const client = new QueryClient();
  client.setQueryData(["products", "bag-suggestions"], []);
  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <MiniCart />
      <CartPage />
    </QueryClientProvider>,
  );
}
describe("Workshop shopping bag", () => {
  it("uses the shared storefront through checkout and confirmation", () => {
    expect(isWorkshopRoute("/cart")).toBe(true);
    expect(isWorkshopRoute("/checkout")).toBe(true);
    expect(isWorkshopRoute("/orders/abc")).toBe(true);
    expect(isWorkshopRoute("/orders/abc/payment")).toBe(true);
    expect(isWorkshopRoute("/orders/abc/payment/extra")).toBe(false);
  });
  it("shows guest savings, quantity controls, wishlist and a subtotal without inventing charges", () => {
    const html = render();
    for (const text of [
      "Open cart, 2 items",
      "$1,098",
      "$1,258",
      "$160",
      "Subtotal",
      "At checkout",
      "Save Triple fan GPU",
      "Increase quantity",
      "Quick look",
      "/checkout",
      "/pc-builder",
      "Clear bag",
    ])
      expect(html).toContain(text);
    expect(html).not.toContain("Order total");
  });
  it("uses confirmed server lines and separates coupon discounts from product savings", () => {
    expect(cartLine(item, totals)).toMatchObject({
      amount: 1060,
      unit: 530,
      savings: 198,
    });
    const html = render({ totals }, true);
    for (const text of [
      "Order total",
      "$1,133",
      "$1,060",
      "$198",
      "Coupon discount",
      "SAVE",
      "$30",
      "$103",
    ])
      expect(html).toContain(text);
    expect(html).not.toContain("$1,098");
  });
  it("holds checkout for missing totals, stale prices, unavailable products and coupon errors", () => {
    for (const override of [
      {},
      { totals, isRefreshing: true },
      { totals, items: [{ ...item, product: { ...card, stock: 1 } }] },
      { totals: { ...totals, couponError: "Expired" } },
    ]) {
      expect(render(override, true)).not.toContain('href="/checkout"');
    }
    expect(
      render({ totals: { ...totals, couponError: "Expired" } }, true),
    ).toContain("Remove promo code");
    expect(
      render({ items: [{ ...item, product: { ...card, stock: 0 } }] }),
    ).not.toContain("Refresh cart");
  });
  it("shows a stock correction once on the affected line and blocks checkout", () => {
    const html = render({ items: [{ ...item, product: { ...card, stock: 1 } }] });
    expect(html.match(/Only 1 available\. Reduce your quantity/g)).toHaveLength(1);
    expect(html).not.toContain('href="/checkout"');
  });
  it("preserves loading, retry and empty bag navigation", () => {
    expect(render({ isLoading: true })).toContain("Loading your cart");
    expect(render({ error: new Error("Offline") })).toContain("Retry cart");
    const html = render({ items: [], count: 0 });
    expect(html).toContain("Your bag is empty.");
    expect(html).toContain('href="/products"');
    expect(html).not.toContain('href="/checkout"');
  });
  it("enforces both stock and the per-item cart maximum", () => {
    expect(cartStockState({ ...card, stock: 2 }, 1).label).toBe("Only 2 left");
    expect(cartStockState({ ...card, stock: 25 }, 10)).toMatchObject({
      canIncrease: false,
      blockingMessage: null,
    });
    expect(
      cartStockState({ ...card, stock: 25 }, 11).blockingMessage,
    ).toBeTruthy();
  });
  it("reads joined specification objects, arrays and malformed snapshots", () => {
    expect(cartSpecifications({ Memory: "12 GB", Cores: 8 })).toEqual([
      { key: "Memory", value: "12 GB" },
      { key: "Cores", value: "8" },
    ]);
    expect(cartSpecifications('[{"key":"Type","value":"DDR5"},null]')).toEqual([
      { key: "Type", value: "DDR5" },
    ]);
    expect(cartSpecifications("bad json")).toEqual([]);
  });
  it("prioritizes complements, dropping duplicates, conflicting sockets, inactive products and unknown PSU requirements", () => {
    const cpu = {
      ...card,
      id: "cpu",
      category: "CPU",
      specifications: [{ key: "Socket", value: "AM5" }],
    };
    const board = { ...cpu, id: "board", category: "Motherboard" };
    const monitor = { ...card, id: "screen", category: "Monitor" };
    const mouse = { ...card, id: "mouse", category: "Mouse" };
    expect(
      bagSuggestions(
        [card, cpu],
        [
          mouse,
          card,
          board,
          board,
          {
            ...board,
            id: "wrong",
            specifications: [{ key: "Socket", value: "AM4" }],
          },
          monitor,
          { ...mouse, id: "sold", stock: 0 },
          { ...mouse, id: "hidden", isActive: false },
          { ...card, id: "psu", category: "Power Supply" },
        ],
      ),
    ).toEqual({ paired: [board, monitor], products: [board, monitor, mouse] });
  });
});
