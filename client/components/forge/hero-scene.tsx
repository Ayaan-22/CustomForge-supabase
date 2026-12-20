"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Reveal } from "./experience";

export function HeroScene() {
  const target = useRef<HTMLDivElement>(null);
  const [reduced, setReduced] = useState(true);
  const video = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const source = process.env.NEXT_PUBLIC_HERO_VIDEO;
  useEffect(() => {
    const element = target.current;
    if (!element) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(motion.matches);
    sync();
    motion.addEventListener("change", sync);
    const observer = new IntersectionObserver(([entry]) => {
      element.classList.toggle("in-view", entry.isIntersecting);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", sync);
    };
  }, []);
  useEffect(() => {
    if (!video.current) return;
    const element = video.current;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void element.play().catch(() => {});
      else element.pause();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [source, reduced, failed]);
  return (
    <div ref={target} className="workshop-scene">
      <div className="workshop-photo">
        <Image
          src="/workshop/hero.webp"
          alt="Two friends assembling a gaming PC at a workbench"
          fill
          priority
          fetchPriority="high"
          sizes="(max-width: 700px) 150vw, 100vw"
        />
        {source && !reduced && !failed ? (
          <video
            ref={video}
            src={source}
            poster="/workshop/hero.webp"
            autoPlay
            muted
            loop
            playsInline
            preload="none"
            onError={() => setFailed(true)}
            aria-hidden="true"
          />
        ) : (
          <div className="workshop-fans" aria-hidden="true">
            <i />
            <i />
          </div>
        )}
      </div>
    </div>
  );
}

const parts = [
  {
    name: "Case",
    category: "Case",
    detail:
      "Check the case’s GPU clearance and motherboard size before choosing a frame.",
  },
  {
    name: "Cooler",
    category: "Cooler",
    detail:
      "Match the cooler to the CPU socket and check its height against the case.",
  },
  {
    name: "Graphics card",
    category: "GPU",
    detail:
      "Check the card’s length, slot width and power connectors against your build.",
  },
];

export function BuildStory() {
  const [viewMode, setViewMode] = useState<"Assembled" | "Exploded">();
  const exploded = viewMode !== "Assembled";
  const [selected, setSelected] = useState<(typeof parts)[number]>();
  return (
    <Reveal className="workshop-paper">
      <section
        className="workshop-wrap parts-explorer"
        aria-label="Explore PC components"
      >
        <div className="parts-copy">
          <h2>Inside the build</h2>
          <p>Select a part to see where it fits.</p>
          <div className="parts-controls" role="group" aria-label="PC view">
            {(["Assembled", "Exploded"] as const).map((view) => (
              <button
                key={view}
                aria-pressed={exploded === (view === "Exploded")}
                onClick={() => setViewMode(view)}
              >
                {view}
              </button>
            ))}
          </div>
          <Link href="/pc-builder" prefetch={false} className="workshop-button">
            Start your build <ArrowUpRight />
          </Link>
        </div>
        <div
          className="parts-scene"
          data-exploded={exploded}
          data-mode={viewMode}
        >
          <div className="parts-model" aria-hidden="true">
            <Image
              src="/workshop/assembled.webp"
              alt=""
              fill
              sizes="(max-width: 700px) 100vw, 60vw"
            />
            {/* The layers share one downloaded render, clipped along the part outlines. */}
            {["chassis", "board", "gpu", "panel"].map((layer) => (
              <Image
                key={layer}
                className={`part-${layer}`}
                src="/workshop/exploded.webp"
                alt=""
                fill
                sizes="(max-width: 700px) 100vw, 60vw"
              />
            ))}
          </div>
          {parts.map((part) => (
            <button
              key={part.category}
              className={`part-pin pin-${part.category}`}
              aria-pressed={selected === part}
              aria-controls="part-info"
              onClick={() => setSelected(selected === part ? undefined : part)}
            >
              {part.name}
            </button>
          ))}
        </div>
        <div id="part-info" aria-live="polite">
          {selected && (
            <>
              <p>{selected.detail}</p>
              <Link
                className="workshop-link"
                href={`/products?category=${selected.category}`}
              >
                Shop {selected.name.toLowerCase()}s <ArrowUpRight />
              </Link>
            </>
          )}
        </div>
      </section>
    </Reveal>
  );
}
