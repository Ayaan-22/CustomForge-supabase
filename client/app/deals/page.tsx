import type { Metadata } from "next";
import { Catalog } from "@/components/forge/catalog";

export const metadata: Metadata = {
  title: "Hardware Deals & Discounts",
  description:
    "Save on discounted gaming PCs, graphics cards, processors, and peripherals at CustomForge.",
  alternates: { canonical: "/deals" },
  openGraph: {
    title: "Hardware Deals & Discounts | CustomForge",
    description:
      "Save on discounted gaming PCs, graphics cards, processors, and peripherals at CustomForge.",
    url: "/deals",
  },
};

export default function DealsPage() {
  return <Catalog dealsOnly />;
}
