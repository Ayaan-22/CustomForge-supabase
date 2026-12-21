import type { Product } from "@/lib/types";
import type { CartStoreItem } from "./cart-store";
import type { CartResponse } from "@/services/cart-service";
import { MAX_UNITS_PER_PRODUCT } from "./product-detail";

// Cart joins return raw product columns, unlike the normalized product API.
export function cartSpecifications(
  raw: unknown,
): NonNullable<Product["specifications"]> {
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!raw || typeof raw !== "object") return [];
  const entries = Array.isArray(raw)
    ? raw
    : Object.entries(raw).map(([key, value]) => ({ key, value }));
  return entries.flatMap((entry) =>
    typeof entry?.key === "string" &&
    ["string", "number"].includes(typeof entry.value)
      ? [{ key: entry.key, value: String(entry.value) }]
      : [],
  );
}

export function cartLine(item: CartStoreItem, totals?: CartResponse["totals"]) {
  const { product, quantity } = item;
  const server = totals?.items?.find((line) => line.product.id === item.id);
  const unit = server?.unitPrice ?? product.finalPrice ?? product.originalPrice;
  const amount = server?.lineTotal ?? unit * quantity;
  const original = product.originalPrice * quantity;
  return {
    ...item,
    unit,
    amount,
    original,
    savings:
      totals && !server
        ? 0
        : Math.max(0, Math.round((original - amount) * 100) / 100),
    status: cartStockState(product, quantity),
  };
}

/** Display catalog limits without treating missing or malformed stock as zero. */
export function cartStockState(product: Product, quantity: number) {
  const stock =
    typeof product.stock === "number" &&
    Number.isSafeInteger(product.stock) &&
    product.stock >= 0
      ? product.stock
      : undefined;
  const unavailable =
    product.isActive === false ||
    product.availability === "Out of Stock" ||
    stock === 0;
  const exceedsStock = stock !== undefined && quantity > stock;
  return {
    canIncrease:
      !unavailable &&
      quantity < MAX_UNITS_PER_PRODUCT &&
      (stock === undefined || quantity < stock),
    blockingMessage: unavailable
      ? "Currently unavailable. Remove this item to continue."
      : exceedsStock
        ? `Only ${stock} available. Reduce your quantity to continue.`
        : quantity > MAX_UNITS_PER_PRODUCT
          ? `Reduce the quantity to ${MAX_UNITS_PER_PRODUCT} or fewer to continue.`
          : null,
    label: unavailable
      ? "Unavailable"
      : product.availability === "Preorder"
        ? "Preorder"
        : quantity >= MAX_UNITS_PER_PRODUCT
          ? "Bag limit reached"
          : stock === undefined
            ? "Stock checked at checkout"
            : quantity >= stock
              ? quantity === stock
                ? `All ${stock} in bag`
                : "Over stock limit"
              : stock <= 2
                ? `Only ${stock} left`
                : "In stock",
  };
}
