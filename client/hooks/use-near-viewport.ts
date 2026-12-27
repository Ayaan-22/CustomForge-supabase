"use client";

import { useEffect, useRef, useState } from "react";

/** Enable a section once, shortly before it scrolls into view. */
export function useNearViewport<T extends HTMLElement>(margin = "400px", enabled = true) {
  const target = useRef<T>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const element = target.current;
    if (!enabled || !element || ready) return;
    if (!window.IntersectionObserver) {
      setReady(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        setReady(true);
      }
    }, { rootMargin: margin });
    observer.observe(element);
    return () => observer.disconnect();
  }, [enabled, margin, ready]);
  return { target, ready };
}
