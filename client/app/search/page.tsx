import type { Metadata } from "next";
import { Suspense } from "react";
import { Catalog } from "@/components/forge/catalog";
import RouteLoading from "@/components/forge/route-loading";

export const metadata: Metadata = {
  title: "Search Hardware",
  description:
    "Search CustomForge for GPUs, CPUs, gaming PCs, components, and accessories.",
  alternates: { canonical: "/search" },
  robots: { index: false, follow: true },
};

export default function SearchPage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <Catalog />
    </Suspense>
  );
}
