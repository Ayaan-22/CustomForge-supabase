import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Compare Hardware",
  description:
    "Compare up to four gaming PC components or peripherals side by side on specs, pricing, and availability.",
  alternates: { canonical: "/compare" },
  openGraph: {
    title: "Compare Hardware | CustomForge",
    description:
      "Compare up to four gaming PC components or peripherals side by side on specs, pricing, and availability.",
    url: "/compare",
  },
};

export default function CompareLayout({ children }: { children: ReactNode }) {
  return children;
}
