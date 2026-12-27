"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const catalog = (path: string) =>
  ["/products", "/search", "/deals"].includes(path);
const card = (path: string) =>
  ".gear-catalog .photo a.open[href=" +
  CSS.escape(path) +
  "] img.forge-card-photo:not(.is-obscured)";
const detail = ".detail-page .gallery .stage .lens img";

type Flight = {
  to: string;
  selector: string;
  from: DOMRect;
  src: string;
  time: number;
};

// Capture the visible photo before Next changes the page or restores scroll.
// Never intercept navigation, prefetch a listing or wait for its network request.
export function useStoreTransitions() {
  const pathname = usePathname();
  const flight = useRef<Flight | null>(null);

  useEffect(() => {
    function capture(to: string) {
      flight.current = null;
      if (to === pathname || reduced() || !Element.prototype.animate) return;
      const forward = catalog(pathname) && /^\/products\/[^/]+$/.test(to);
      if (!forward && !(catalog(to) && /^\/products\/[^/]+$/.test(pathname)))
        return;
      const source = document.querySelector<HTMLImageElement>(
        forward ? card(to) : detail,
      );
      if (!source?.naturalWidth) return;
      const from = source.getBoundingClientRect();
      if (!from.width || !from.height || from.bottom <= 0 || from.top >= innerHeight) return;
      flight.current = {
        to,
        selector: forward ? detail : card(pathname),
        from,
        src: source.currentSrc || source.src,
        time: performance.now(),
      };
    }
    function click(event: MouseEvent) {
      if (
        event.button ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const link = event.target instanceof Element && event.target.closest("a");
      if (
        link &&
        link.origin === location.origin &&
        !link.target &&
        !link.hasAttribute("download")
      )
        capture(link.pathname);
    }
    const back = () => capture(location.pathname);
    document.addEventListener("click", click, true);
    window.addEventListener("popstate", back, true);
    return () => {
      document.removeEventListener("click", click, true);
      window.removeEventListener("popstate", back, true);
    };
  }, [pathname]);

  useLayoutEffect(() => {
    const shot = flight.current;
    flight.current = null;
    if (!shot || shot.to !== pathname || reduced()) return;
    const area = document.getElementById("main-content");
    const remaining = 1600 - (performance.now() - shot.time);
    if (!area || remaining <= 0) return;

    // The listing can arrive after a loading boundary. Avoid polling every
    // frame and abandon a stale destination on interruption.
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const listeners = new AbortController();
    let frame = 0;
    let overlay: HTMLImageElement | undefined;
    let flightAnimation: Animation | undefined;
    let fade: Animation | undefined;
    const observer = new MutationObserver(schedule);
    const timeout = window.setTimeout(stop, remaining);
    function stop() {
      observer.disconnect();
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
      listeners.abort();
      flightAnimation?.cancel();
      fade?.cancel();
      overlay?.remove();
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    const draw = () => {
      frame = 0;
      const target = area.querySelector<HTMLImageElement>(shot.selector);
      if (!target) return;
      observer.disconnect();
      clearTimeout(timeout);
      const end = target.getBoundingClientRect();
      if (!end.width || !end.height || end.top >= innerHeight || end.bottom <= 0)
        return stop();

      const photo = new Image();
      photo.alt = "";
      photo.src = shot.src;
      photo.className = "forge-flight";
      overlay = photo;
      Object.assign(photo.style, {
        left: end.left + "px",
        top: end.top + "px",
        width: end.width + "px",
        height: end.height + "px",
      });
      document.body.appendChild(photo);
      // Lay out once at the destination. The moving image needs only a transform.
      const from = shot.from;
      const transform =
        `translate(${from.left - end.left}px, ${from.top - end.top}px) ` +
        `scale(${from.width / end.width}, ${from.height / end.height})`;
      const duration = 380;
      flightAnimation = photo.animate(
        [{ transform }, { transform: "none" }],
        { duration, easing: "cubic-bezier(.2,.8,.2,1)" },
      );
      fade = target.animate(
        [{ opacity: 0 }, { opacity: 0, offset: 0.7 }, { opacity: 1 }],
        { duration },
      );
      flightAnimation.onfinish = stop;
      window.addEventListener("scroll", stop, { signal: listeners.signal });
    };
    const options = { signal: listeners.signal };
    motion.addEventListener("change", stop, options);
    window.addEventListener("resize", stop, options);
    window.addEventListener("pointerdown", stop, options);
    window.addEventListener("keydown", stop, options);
    observer.observe(area, { childList: true, subtree: true });
    schedule();
    return stop;
  }, [pathname]);
}
