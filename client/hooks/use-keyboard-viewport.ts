"use client";

import { useEffect } from "react";

// Some mobile browsers resize only the visual viewport for the keyboard.
// Keep portaled forms in that visible area, without reacting to pinch zoom.
export function useKeyboardViewport() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const root = document.documentElement;
    let frame = 0;
    function reset() {
      root.style.removeProperty("--keyboard-height");
      root.style.removeProperty("--keyboard-top");
    }
    function measure() {
      const field = document.activeElement;
      if (
        !viewport || viewport.scale !== 1 ||
        !(field instanceof HTMLElement) ||
        !field.matches("input, textarea, [contenteditable=true]") ||
        window.innerHeight - viewport.height < 100
      ) {
        reset();
        return;
      }
      root.style.setProperty("--keyboard-height", viewport.height + "px");
      root.style.setProperty("--keyboard-top", viewport.offsetTop + "px");

      // Resize first so a price field inside a scrolling filter tray can move.
      const top = viewport.offsetTop;
      const bottom = top + viewport.height;
      const bounds = field.getBoundingClientRect();
      const inDialog = field.closest('[role="dialog"], [role="alertdialog"]');
      if (bounds.top < top + (inDialog ? 8 : 68) || bounds.bottom > bottom - 8) {
        field.scrollIntoView({
          block: "center",
          inline: "nearest",
          behavior: "instant",
        });
        if (!inDialog) {
          const rect = field.getBoundingClientRect();
          const delta = rect.top + rect.height / 2 - (top + bottom) / 2;
          window.scrollBy({ top: delta, behavior: "instant" });
        }
      }
    }
    function queue() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    }
    function pan() {
      // User scrolling must never pull the page back to the focused field.
      if (viewport && root.style.getPropertyValue("--keyboard-height"))
        root.style.setProperty("--keyboard-top", viewport.offsetTop + "px");
    }
    viewport.addEventListener("resize", queue);
    viewport.addEventListener("scroll", pan);
    document.addEventListener("focusin", queue);
    document.addEventListener("focusout", queue);
    return () => {
      viewport.removeEventListener("resize", queue);
      viewport.removeEventListener("scroll", pan);
      document.removeEventListener("focusin", queue);
      document.removeEventListener("focusout", queue);
      cancelAnimationFrame(frame);
      reset();
    };
  }, []);
}
