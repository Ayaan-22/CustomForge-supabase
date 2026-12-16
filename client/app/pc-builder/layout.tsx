import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "PC Builder",
  description:
    "Configure your custom gaming PC across eight component slots with live compatibility guidance and budget tracking.",
  alternates: { canonical: "/pc-builder" },
  openGraph: {
    title: "PC Builder | CustomForge",
    description:
      "Configure your custom gaming PC across eight component slots with live compatibility guidance and budget tracking.",
    url: "/pc-builder",
  },
};

export default function PcBuilderLayout({ children }: { children: ReactNode }) {
  return children;
}
