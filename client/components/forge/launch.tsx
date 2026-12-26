"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Brand } from "./brand";
import { ForgeBot } from "./forge-bot";
import { StateTitle } from "./recovery";

export function Launch() {
  const [visible, setVisible] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    try {
      if (!started.current && sessionStorage.getItem("customforge-boot"))
        return;
      sessionStorage.setItem("customforge-boot", "1");
    } catch {
      // Never block shopping when session storage is unavailable.
      return;
    }
    if (motion.matches || document.querySelector("dialog[open]")) return;
    started.current = true;
    setVisible(true);
    const dismiss = () => setVisible(false);
    const timer = setTimeout(dismiss, 2270);
    motion.addEventListener("change", dismiss);
    return () => {
      clearTimeout(timer);
      motion.removeEventListener("change", dismiss);
    };
  }, []);

  useEffect(() => {
    const el = dialog.current;
    if (!el || !visible) return;
    el.showModal();
    el.focus({ preventScroll: true });
    return () => el.close();
  }, [visible]);

  if (!visible) return null;
  return (
    <dialog
      ref={dialog}
      className="forge-state forge-launch"
      aria-label="Welcome to CustomForge"
      onCancel={() => setVisible(false)}
    >
      <div className="state-scene">
        <Brand workshop />
        <button
          className="state-skip"
          aria-label="Dismiss welcome animation"
          onClick={() => setVisible(false)}
        >
          <X />
        </button>
        <div className="state-copy">
          <StateTitle>Powering up.</StateTitle>
          <div className="state-load" role="status">
            <div className="state-track">
              <i />
            </div>
            Loading the store
          </div>
        </div>
        <ForgeBot />
        <span className="state-cross" aria-hidden>
          +
        </span>
      </div>
    </dialog>
  );
}
