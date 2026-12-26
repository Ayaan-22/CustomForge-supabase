"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const catalog = (path: string) =>
  ["/products", "/search", "/deals"].includes(path);
const card = (path: string) =>
  ".gear-catalog .photo a.open[href=" +
  CSS.escape(path) +
  "] img.forge-card-photo";
const detail = ".detail-page .gallery .lens img";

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
      // Never hold the router for an exit effect. A fast route replaces the
      // outgoing element immediately, and an interrupted visit fades back in.
      document
        .querySelector("[data-forge-route]")
        ?.animate(
          [
            { opacity: 1 },
            { opacity: 0.55, offset: 0.2 },
            { opacity: 0.55, offset: 0.76 },
            { opacity: 1 },
          ],
          { duration: 740, easing: "ease-in-out" },
        );
      const forward = catalog(pathname) && /^\/products\/[^/]+$/.test(to);
      if (!forward && !(catalog(to) && /^\/products\/[^/]+$/.test(pathname)))
        return;
      const source = document.querySelector<HTMLImageElement>(
        forward ? card(to) : detail,
      );
      if (!source?.naturalWidth) return;
      const from = source.getBoundingClientRect();
      if (!from.width || from.bottom <= 0 || from.top >= innerHeight) return;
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
    if (!shot || shot.to !== pathname) return;
    const area = document.getElementById("main-content");
    if (!area) return;
    let frame = 0;
    let overlay: HTMLImageElement | undefined;
    let fade: Animation | undefined;
    const draw = () => {
      if (reduced() || performance.now() - shot.time > 1600) return;
      const target = area.querySelector<HTMLImageElement>(shot.selector);
      if (!target) {
        frame = requestAnimationFrame(draw);
        return;
      }
      const end = target.getBoundingClientRect();
      if (!end.width || end.top >= innerHeight || end.bottom <= 0) return;
      flight.current = null;
      const photo = new Image();
      photo.alt = "";
      photo.src = shot.src;
      photo.className = "forge-flight";
      overlay = photo;
      document.body.appendChild(photo);
      const box = (rect: DOMRect) => ({
        left: rect.left + "px",
        top: rect.top + "px",
        width: rect.width + "px",
        height: rect.height + "px",
      });
      const animation = photo.animate([box(shot.from), box(end)], {
        duration: 455,
        easing: "cubic-bezier(.2,.78,.18,1)",
      });
      fade = target.animate(
        [{ opacity: 0 }, { opacity: 0, offset: 0.75 }, { opacity: 1 }],
        { duration: 455 },
      );
      animation.onfinish = () => photo.remove();
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      overlay?.remove();
      fade?.cancel();
    };
  }, [pathname]);
}
