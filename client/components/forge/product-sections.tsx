"use client";

import { useEffect, useRef, useState } from "react";

type Section = { id: string; label: string };

/** Anchors stay usable without JavaScript; observers only enhance the active state. */
export function ProductSections({ sections }: { sections: Section[] }) {
  const nav = useRef<HTMLElement>(null);
  const [active, setActive] = useState(sections[0].id);
  const signature = sections.map(({ id }) => id).join(",");
  useEffect(() => {
    const wrapper = nav.current?.closest<HTMLElement>(".workshop-detail");
    const header = document.querySelector<HTMLElement>(".forge-header");
    if (!wrapper || !header || !window.ResizeObserver) return;
    const measure = () =>
      wrapper.style.setProperty(
        "--forge-header-size",
        `${header.getBoundingClientRect().height}px`,
      );
    measure();
    const size = new ResizeObserver(measure);
    size.observe(header);
    return () => size.disconnect();
  }, []);
  useEffect(() => {
    const elements = signature
      .split(",")
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => !!element);
    const anchor = document.getElementById(location.hash.slice(1));
    if (anchor && nav.current?.closest(".workshop-detail")?.contains(anchor)) {
      if (anchor instanceof HTMLDetailsElement) anchor.open = true;
      anchor.scrollIntoView({ behavior: "instant" });
    }
    if (!window.IntersectionObserver) return;
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        // The two adjacent technical sections can be visible simultaneously.
        const current = elements
          .filter((element) => visible.has(element.id))
          .at(-1);
        if (current)
          setActive((previous) =>
            visible.has(previous) ? previous : current.id,
          );
      },
      { rootMargin: "-25% 0px -50% 0px", threshold: 0 },
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [signature]);
  useEffect(() => {
    const bar = nav.current;
    const selected = bar?.querySelector<HTMLElement>("[aria-current]");
    if (!bar || !selected || bar.scrollWidth <= bar.clientWidth) return;
    bar.scrollLeft =
      selected.offsetLeft - (bar.clientWidth - selected.offsetWidth) / 2;
  }, [active]);
  return (
    <nav ref={nav} className="links gutter" aria-label="Product sections">
      {sections.map(({ id, label }) => (
        <a
          key={id}
          href={`#${id}`}
          aria-current={active === id ? "location" : undefined}
          onClick={() => setActive(id)}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
