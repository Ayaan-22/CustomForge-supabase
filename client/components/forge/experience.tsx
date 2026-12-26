"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Launch } from "./launch";
import { useKeyboardViewport } from "@/hooks/use-keyboard-viewport";
import { useStoreTransitions } from "@/hooks/use-product-transition";
import { useForgeStore } from "@/lib/forge-store";
import RouteLoading from "./route-loading";

export function StoreExperience({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [initialPath] = useState(pathname);
  const [navigated, setNavigated] = useState(false);
  useStoreTransitions();
  useKeyboardViewport();
  useEffect(() => {
    void useForgeStore.persist.rehydrate();
  }, []);
  useEffect(() => {
    if (pathname !== initialPath) setNavigated(true);
  }, [initialPath, pathname]);
  return (
    <>
      <Launch />
      <div
        key={pathname}
        data-forge-route=""
        className={
          pathname !== initialPath || navigated
            ? "forge-route-entry"
            : undefined
        }
      >
        {pathname === "/" ? (
          children
        ) : (
          <Suspense fallback={<RouteLoading />}>{children}</Suspense>
        )}
      </div>
    </>
  );
}

export function Reveal({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const target = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = target.current;
    if (!element || !window.IntersectionObserver) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (preference.matches) return;
    let initialEntry = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Leave every section untouched during startup. Only a later viewport
        // entry adds motion, avoiding both synchronous rect reads and off-screen
        // style changes while the hero paints.
        if (initialEntry) {
          initialEntry = false;
          if (
            entry.isIntersecting ||
            entry.boundingClientRect.top < window.innerHeight
          )
            observer.disconnect();
          return;
        }
        if (entry.isIntersecting) {
          element.classList.add("forge-reveal-enter");
          observer.disconnect();
        }
      },
      { threshold: 0.08 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={target} className={className}>
      {children}
    </div>
  );
}
