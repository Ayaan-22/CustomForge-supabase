import { finalPrice, formatPrice } from "./format";
import type { Product } from "./types";

export function salePrice(item: Product) {
  return (
    item.finalPrice ?? finalPrice(item.originalPrice, item.discountPercentage)
  );
}
export function displayMoney(amount: number) {
  return formatPrice(amount).replace(/\.00$/, "");
}

// Matches CART_CONFIG.MAX_QUANTITY in the cart controller.
export const MAX_UNITS_PER_PRODUCT = 10;

export function availableUnits(
  product: Product,
  cart: { id: string; quantity: number }[],
) {
  if (product.isActive === false || product.availability === "Out of Stock") return 0;
  const limit = Math.min(
    product.stock ?? MAX_UNITS_PER_PRODUCT,
    MAX_UNITS_PER_PRODUCT,
  );
  return Math.max(
    0,
    limit - (cart.find((item) => item.id === product.id)?.quantity ?? 0),
  );
}

export function checkCartQuantity(product: Product, quantity: number, current = 0) {
  const limit = availableUnits(product, []);
  if (!limit) throw new Error("This item is sold out.");
  if (!Number.isInteger(quantity) || quantity < 1 || quantity + current > limit)
    throw new Error(`You can have up to ${limit} of this item in your bag.`);
}

export function galleryViews(images: string[]) {
  const sources = [...new Set(images.filter(Boolean))];
  if (!sources.length)
    return [
      {
        src: "/gaming-component.jpg",
        name: "Image unavailable",
        scale: 1,
        origin: "center",
      },
    ];
  const views = sources.map((src, index) => ({
    src,
    name: index ? "View " + (index + 1) : "Product view",
    scale: 1,
    origin: "center",
  }));
  if (sources.length === 1)
    views.push(
      ...[
        { name: "Close-up", origin: "center", scale: 1.65 },
        { name: "Left detail", origin: "23% 48%", scale: 2.1 },
        { name: "Right detail", origin: "77% 48%", scale: 2.1 },
      ].map((v) => ({ ...v, src: sources[0] })),
    );
  return views;
}

export function clearanceMessage(card: number, space: number) {
  if (![card, space].every((v) => Number.isFinite(v) && v > 0))
    return "Enter both lengths in millimeters.";
  const gap = Math.round((space - card) * 100) / 100;
  if (gap < 0)
    return (
      "Too short by " + -gap + " mm. Choose a shorter card or a larger case."
    );
  if (!gap)
    return "No spare length. Confirm the fit with the case manufacturer.";
  return (
    "Fits lengthwise with " +
    gap +
    " mm to spare. Check slot width, cooling and cable clearance too."
  );
}
