import type { Metadata } from "next";
import type { ReactNode } from "react";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "PC Builder",
  description:
    "Configure your custom gaming PC across eight component slots with live compatibility guidance and budget tracking.",
  path: "/pc-builder",
});

export default function PcBuilderLayout({ children }: { children: ReactNode }) {
  return children;
}
