"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

const setups = [
  {
    name: "The night shift",
    image: "night",
    description:
      "A wide display, warm desk lighting and a wood-front tower for late-night sessions.",
    gear: ["Monitor", "Case", "Keyboard"],
  },
  {
    name: "Small desk, big tower",
    image: "compact",
    description:
      "A compact keyboard leaves space for the mouse, with the headset on a stand beside the screen.",
    gear: ["Keyboard", "Mouse", "Headset"],
  },
  {
    name: "Race weekend",
    image: "racing",
    description:
      "An ultrawide display set just behind the wheel brings the track into view.",
    gear: ["Monitor", "Peripherals", "GPU"],
  },
];

export function SetupGallery() {
  const trigger = useRef<HTMLButtonElement>(null);
  function openGallery(button: HTMLButtonElement, position: number) {
    trigger.current = button;
    setIndex(position);
  }
  const [index, setIndex] = useState<number | null>(null);
  const current = setups[index ?? 0];
  function move(direction: number) {
    setIndex(
      (position) =>
        ((position ?? 0) + direction + setups.length) % setups.length,
    );
  }
  return (
    <>
      <div className="workshop-heading">
        <h2>
          From the community
          <svg
            viewBox="0 0 82 106"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M5 0Q0 20 24 24T42 49M30 73Q22 54 38 49Q56 43 62 63L69 82Q73 97 57 100Q42 103 37 90ZM45 55L47 62M44 77L43 73M55 73L54 69M48 85Q56 90 61 81M60 36L65 25M69 44L80 39M50 33L48 25" />
          </svg>
        </h2>
        <button
          className="workshop-link"
          aria-haspopup="dialog"
          onClick={(event) => openGallery(event.currentTarget, 0)}
        >
          View all builds <ArrowUpRight />
        </button>
      </div>
      <div className="setup-gallery">
        {setups.map((setup, i) => (
          <button
            key={setup.image}
            aria-haspopup="dialog"
            onClick={(event) => openGallery(event.currentTarget, i)}
          >
            <span>
              <Image
                src={`/workshop/${setup.image}.webp`}
                alt=""
                fill
                sizes="(max-width: 700px) 100vw, 50vw"
              />
            </span>
            {setup.name}
          </button>
        ))}
      </div>
      <Dialog
        open={index !== null}
        onOpenChange={(open) => {
          if (!open) setIndex(null);
        }}
      >
        <DialogContent
          className="setup-view"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            trigger.current?.focus({ preventScroll: true });
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") move(-1);
            if (e.key === "ArrowRight") move(1);
          }}
        >
          <DialogTitle aria-live="polite">{current.name}</DialogTitle>
          <Image
            key={current.image}
            src={`/workshop/${current.image}.webp`}
            width={1254}
            height={414}
            alt={current.name}
          />
          <DialogDescription>{current.description}</DialogDescription>
          <div className="setup-links">
            {current.gear.map((category) => (
              <Link
                key={category}
                className="workshop-link"
                onClick={() => setIndex(null)}
                href={`/products?category=${category}`}
              >
                {category} <ArrowUpRight />
              </Link>
            ))}
            <Link
              className="workshop-button"
              href="/pc-builder"
              onClick={() => setIndex(null)}
            >
              Build a PC <ArrowUpRight />
            </Link>
          </div>
          <div className="setup-pagination">
            <button aria-label="Previous setup" onClick={() => move(-1)}>
              <ChevronLeft />
            </button>
            {index !== null && `${index + 1} / ${setups.length}`}
            <button aria-label="Next setup" onClick={() => move(1)}>
              <ChevronRight />
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
