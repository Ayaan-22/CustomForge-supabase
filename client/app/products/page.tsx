import type { Metadata } from "next";
import { Catalog } from "@/components/forge/catalog";

export const metadata: Metadata = {
  title: "Products Catalog",
  description:
    "Browse GPUs, CPUs, motherboards, RAM, NVMe storage, power supplies, cooling, cases, and gaming peripherals.",
  alternates: { canonical: "/products" },
  openGraph: {
    title: "Products Catalog | CustomForge",
    description:
      "Browse GPUs, CPUs, motherboards, RAM, NVMe storage, power supplies, cooling, cases, and gaming peripherals.",
    url: "/products",
  },
};

export default function ProductsPage() {
  return <Catalog />;
}
