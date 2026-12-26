"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Recovery } from "@/components/forge/recovery";
export default function StoreError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Storefront error", error.digest || error.message);
  }, [error]);
  const path = usePathname();
  return (
    <Recovery
      kind={path === "/pc-builder" ? "builder" : "crash"}
      retry={reset}
    />
  );
}
