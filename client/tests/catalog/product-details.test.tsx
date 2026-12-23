import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ProductDetails } from "@/components/forge/product-details";
import { isWorkshopRoute } from "@/components/forge/workshop";
import {
  clearanceMessage,
  galleryViews,
  availableUnits,
  salePrice,
} from "@/lib/product-detail";
import { gpuLengthMm } from "@/lib/compatibility";
import type { Product } from "@/lib/types";

vi.mock("@/hooks/use-cart", () => ({
  useCart: () => ({ items: [], isPending: () => false, isLoading: false }),
}));
vi.mock("@/hooks/use-wishlist", () => ({
  useIsInWishlist: () => false,
  useToggleWishlist: () => ({ isLoading: false }),
}));
vi.mock("@/components/forge/experience", () => ({
  Reveal: ({ children }: { children: React.ReactNode }) => children,
}));

const product: Product = {
  id: "test-card",
  category: "GPU",
  brand: "Test",
  name: "Triple fan GPU",
  sku: "G-12",
  availability: "In Stock",
  stock: 3,
  originalPrice: 629,
  finalPrice: 549,
  discountPercentage: 13,
  images: ["/workshop/gpu.webp"],
  description: "A card for a test rig.",
  features: ["Ray tracing"],
  ratings: { average: 4, totalReviews: 1 },
  specifications: [{ key: "Card length", value: "300 mm" }],
};
function markup(item: Product) {
  const client = new QueryClient();
  client.setQueryData(["products", item.id, "related"], { data: [] });
  client.setQueryData(
    ["reviews", item.id, { page: 1, limit: 20, sort: "recent" }],
    {
      data: [
        {
          id: "r1",
          rating: 4,
          title: "This is my review",
          comment: "Test feedback",
          verifiedPurchase: true,
        },
      ],
      pagination: { total: 1 },
    },
  );
  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <ProductDetails product={item} />
    </QueryClientProvider>,
  );
}
describe("workshop product pages", () => {
  it("uses workshop navigation for shopping and account entry routes", () => {
    expect(isWorkshopRoute("/products/test-card")).toBe(true);
    expect(isWorkshopRoute("/products")).toBe(true);
    expect(isWorkshopRoute("/products/test-card/other")).toBe(false);
    expect(isWorkshopRoute("/login")).toBe(true);
    expect(isWorkshopRoute("/profile")).toBe(false);
  });
  it("renders gallery, pricing, buying, planning, feedback, and comparison actions", () => {
    const html = markup(product);
    for (const label of [
      "Zoom Triple fan GPU",
      "Expand photo",
      "Show Close-up",
      "$549",
      "$629",
      "Save $80",
      "Increase quantity",
      "Add to bag",
      "Add to Wishlist",
      "Compare Triple fan GPU",
      "/pc-builder",
      "300 mm",
      "Check fit",
      "Complete your setup.",
      "Verified purchase",
      "Test feedback",
      "/orders",
      "/compare",
      "Compare graphics cards.",
    ])
      expect(html).toContain(label);
    expect(html).not.toContain('name="length"');
  });
  it("allows manual entry when a GPU has no usable length", () => {
    const html = markup({ ...product, specifications: [] });
    expect(html).toContain('name="length"');
    expect(html).toContain('name="space"');
  });
  it("preserves PC details and unavailable states without unrelated fit advice", () => {
    const html = markup({
      ...product,
      availability: "Out of Stock",
      category: "Prebuilt PCs",
      pcDetails: { operating_system: "Test OS", warranty_period: "24 months" },
      sku: "CF-DEMO-1",
    });
    for (const label of ["Test OS", "24 months", "Demo listing", "Sold out"])
      expect(html).toContain(label);
    expect(html).not.toContain("Check fit");
  });
  it("preserves real image order and keeps single-photo close-ups on the original source", () => {
    expect(galleryViews([])[0].name).toBe("Image unavailable");
    expect(galleryViews(["a", "a", "b"]).map((v) => v.src)).toEqual(["a", "b"]);
    const views = galleryViews(["a"]);
    expect(views).toHaveLength(4);
    expect(views.every((v) => v.src === "a")).toBe(true);
    expect(views[1].scale).toBeGreaterThan(1);
  });
  it("uses the actual discounted price and limits quantities that are already in the bag", () => {
    expect(salePrice(product)).toBe(549);
    expect(
      salePrice({ ...product, originalPrice: 100, finalPrice: undefined }),
    ).toBe(87);
    expect(availableUnits(product, [{ id: product.id, quantity: 2 }])).toBe(1);
    expect(availableUnits(product, [{ id: product.id, quantity: 4 }])).toBe(0);
    expect(
      availableUnits({ ...product, availability: "Out of Stock" }, []),
    ).toBe(0);
  });
  it("respects the cart limit, including items in the bag and zero-stock preorders", () => {
    expect(
      availableUnits({ ...product, stock: 25 }, [
        { id: product.id, quantity: 9 },
      ]),
    ).toBe(1);
    expect(availableUnits({ ...product, stock: undefined }, [])).toBe(10);
    expect(
      availableUnits({ ...product, availability: "Preorder", stock: 0 }, []),
    ).toBe(0);
    expect(
      markup({ ...product, stock: 0, availability: "Preorder" }),
    ).toContain("Unavailable");
  });
  it("checks only explicit millimeters, handles exact fits and never promises overall compatibility", () => {
    expect(gpuLengthMm(product)).toBe(300);
    expect(
      gpuLengthMm({
        ...product,
        specifications: [{ key: "Length", value: "300 x 120 mm" }],
      }),
    ).toBe(0);
    expect(clearanceMessage(300, 340)).toContain("40 mm to spare");
    expect(clearanceMessage(300.1, 300)).toContain("Too short by 0.1 mm");
    expect(clearanceMessage(300, 300)).toContain("No spare");
    expect(clearanceMessage(0, 300)).toContain("Enter both");
  });
});
