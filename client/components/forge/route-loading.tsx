"use client";

import { usePathname } from "next/navigation";
import { isWorkshopRoute } from "./workshop";
import { PagePending } from "./pending";

export function pendingView(path: string) {
  if (!isWorkshopRoute(path)) return "store";
  if (path === "/") return "home";
  if (path.startsWith("/products/")) return "product";
  if (["/products", "/search", "/deals"].includes(path)) return "catalog";
  if (path === "/pc-builder") return "builder";
  if (path === "/cart") return "cart";
  if (path === "/checkout") return "checkout";
  if (path === "/wishlist") return "wishlist";
  if (path === "/compare") return "compare";
  if (path === "/orders") return "orders";
  if (path.startsWith("/orders/"))
    return path.endsWith("/payment") ? "payment" : "order";
  if (/^\/(profile|addresses|payment-methods)(\/|$)/.test(path))
    return "account";
  if (
    /^\/(login|register|reset-password|verify-email|forgot-password)(\/|$)/.test(
      path,
    )
  )
    return "access";
  return "store";
}

export default function RouteLoading() {
  return (
    <PagePending
      view={pendingView(usePathname())}
      retry={() => window.location.reload()}
    />
  );
}
