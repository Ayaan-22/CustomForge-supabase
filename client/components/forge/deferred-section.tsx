"use client";

import { useNearViewport } from "@/hooks/use-near-viewport";

/** Mount shopping widgets just before they enter view, keeping hero startup light. */
export function DeferredSection({
  children,
  fallback,
  className,
}: {
  children: React.ReactNode;
  fallback: React.ReactNode;
  className?: string;
}) {
  const { target, ready } = useNearViewport<HTMLDivElement>();
  return (
    <div
      ref={target}
      className={className}
      data-forge-deferred={ready ? undefined : "pending"}
    >
      {ready ? children : fallback}
    </div>
  );
}
