import type { Metadata } from "next";
import { Catalog } from "@/components/forge/catalog";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Products Catalog",
  description:
    "Browse GPUs, CPUs, motherboards, RAM, NVMe storage, power supplies, cooling, cases, and gaming peripherals.",
  path: "/products",
});

export default function ProductsPage() {
  return <Catalog />;
}
