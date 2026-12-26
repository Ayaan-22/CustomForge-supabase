import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  HomeCommunity,
  HomeRecommendations,
} from "@/components/forge/home-widgets";
import { ProductCard } from "@/components/product-card";
import type { Product } from "@/lib/types";

vi.mock("@/hooks/use-cart", () => ({
  useCart: () => ({ items: [], isPending: () => false }),
}));
vi.mock("@/hooks/use-wishlist", () => ({
  useIsInWishlist: () => false,
  useToggleWishlist: () => ({ isLoading: false }),
}));

function product(id: string): Product {
  return {
    id,
    name: `Graphics card ${id}`,
    category: "GPU",
    brand: "Test",
    sku: `TEST-${id}`,
    originalPrice: 100,
    availability: "In Stock",
    images: [],
    description: "",
    ratings: { average: 0, totalReviews: 0 },
    specifications: [{ key: "VRAM", value: "12 GB" }],
  };
}

function renderShelves(top: Product[]) {
  const client = new QueryClient();
  client.setQueryData(["products", "top"], { data: top });
  client.setQueryData(["products", "home-arrivals"], {
    data: [product("new")],
  });
  client.setQueryData(["products", "featured"], {
    data: [product("featured")],
  });
  client.setQueryData(["reviews", "home", "featured"], { data: [] });
  client.setQueryData(["reviews", "home", "a"], {
    data: [{ id: "review", rating: 4, comment: "Fits my case." }],
  });
  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <HomeRecommendations />
      <HomeCommunity />
    </QueryClientProvider>,
  );
}

describe("homepage shopping and reviews", () => {
  it("keeps all four recommendations and links feedback to the reviewed product", () => {
    const html = renderShelves(["a", "b", "c", "d"].map(product));
    expect(html).toContain("Player favorites");
    expect(html).toContain("Next recommendation");
    expect(html).toContain("Graphics card d");
    expect(html).toContain("Fits my case.");
    expect(html).toContain("/products/a#reviews");
  });

  it("uses arrivals and the featured review link when there are no favorites", () => {
    const html = renderShelves([]);
    expect(html).toContain("New arrivals");
    expect(html).toContain("Graphics card new");
    expect(html).not.toContain("Next recommendation");
    expect(html).toContain("/products/featured#reviews");
    expect(html).not.toContain("Fits my case.");
  });

  it("disables purchase while the catalog is displaying previous results", () => {
    const html = renderToStaticMarkup(<ProductCard catalog updating product={product("pending")} />);
    const tag = html.match(/<button[^>]*aria-label="Add to cart: Graphics card pending"[^>]*>/)?.[0];
    expect(tag).toContain("disabled");
  });

  it("keeps product actions, discounts and ratings available on the new catalog cards", () => {
    const html = renderToStaticMarkup(
      <ProductCard
        catalog
        product={{
          ...product("a"),
          discountPercentage: 20,
          ratings: { average: 4.5, totalReviews: 12 },
        }}
      />,
    );
    for (const text of [
      "/products/a",
      "12 GB",
      "Compare Graphics card a",
      "Quick view Graphics card a",
      "Add to cart: Graphics card a",
      "4.5 stars from 12 reviews",
      "$80",
      "<del>$100</del>",
      "−20%",
    ]) {
      expect(html).toContain(text);
    }
    const sold = renderToStaticMarkup(
      <ProductCard
        catalog
        product={{ ...product("b"), availability: "Out of Stock" }}
      />,
    );
    expect(sold).toContain("Out of stock: Graphics card b");
    expect(sold).toContain("Sold out");
    expect(sold).toContain("No reviews yet");
  });
  it("keeps full specifications on standard cards and accessible actions on compact cards", () => {
    const item = product("stock");
    const catalog = renderToStaticMarkup(<ProductCard product={item} />);
    const compact = renderToStaticMarkup(
      <ProductCard
        compact
        product={{ ...item, availability: "Out of Stock" }}
      />,
    );
    expect(catalog).toContain("12 GB");
    expect(compact).toContain("Quick view Graphics card stock");
    expect(compact).toContain("Out of stock: Graphics card stock");
    expect(compact).toContain("/products/stock");
  });
});
