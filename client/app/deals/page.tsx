import type { Metadata } from "next";
import { Catalog } from "@/components/forge/catalog";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Hardware Deals & Discounts",
  description:
    "Save on discounted gaming PCs, graphics cards, processors, and peripherals at CustomForge.",
  path: "/deals",
});

export default function DealsPage() {
  return <Catalog dealsOnly />;
}
