"use client";
import { useRef, useState } from "react";
import { ProductImage as Image } from "@/components/forge/product-image";
import {
  Expand,
  Minus,
  Plus,
  ChevronLeft,
  ChevronRight,
  Play,
  Rotate3D,
  Maximize,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { galleryViews } from "@/lib/product-detail";
import { PRODUCT_MEDIA } from "@/lib/product-media";
import type { Product } from "@/lib/types";

export function ProductMedia({ product }: { product: Product }) {
  const views = galleryViews(product.images);
  const [index, setIndex] = useState(0);
  const active = index % views.length;
  const view = views[active];
  const [large, setLarge] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [scale, setScale] = useState(1);
  const [mode, setMode] = useState<"image" | "video" | "spin">("image");
  const [frame, setFrame] = useState(0);
  const [mediaError, setMediaError] = useState(false);
  const touchOrigin = useRef<{ x: number; y: number } | null>(null);
  const media = PRODUCT_MEDIA[product.sku];

  const select = (i: number) => {
    setIndex(i);
    setMode("image");
    setScale(1);
    setLarge(false);
  };
  function setZoomOrigin(event: React.MouseEvent<HTMLButtonElement>) {
    const el = event.currentTarget;
    const rect = el.getBoundingClientRect();
    const x = (100 * (event.clientX - rect.left)) / rect.width;
    const y = (100 * (event.clientY - rect.top)) / rect.height;
    el.style.setProperty("--focus", x + "% " + y + "%");
  }
  const step = (n: number) =>
    select((active + n + views.length) % views.length);
  const thumbs = views.map((v, i) => (
    <button
      key={i}
      type="button"
      data-photo={i}
      aria-pressed={mode === "image" && i === active}
      aria-label={"Show " + v.name}
      onClick={() => select(i)}
    >
      <span className="lens">
        <Image
          src={v.src}
          alt=""
          fill
          sizes="110px"
          style={{
            transform: "scale(" + v.scale + ")",
            transformOrigin: v.origin,
          }}
        />
      </span>
    </button>
  ));
  const imageKeys = (event: React.KeyboardEvent) => {
    if (mode !== "image" || views.length < 2) return;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      step(event.key === "ArrowRight" ? 1 : -1);
    }
  };
  return (
    <Dialog open={zoom} onOpenChange={setZoom}>
      <div className="gallery">
        <div
          className="stage"
          role="region"
          aria-label={`${product.name} media gallery`}
          tabIndex={mode === "image" && views.length > 1 ? 0 : undefined}
          onKeyDown={(e) => {
            if (e.key === "Escape") setLarge(false);
            imageKeys(e);
          }}
          onTouchStart={(event) => {
            const touch = event.touches.length === 1 ? event.touches[0] : null;
            touchOrigin.current = touch
              ? { x: touch.clientX, y: touch.clientY }
              : null;
          }}
          onTouchCancel={() => {
            touchOrigin.current = null;
          }}
          onTouchEnd={(event) => {
            const touch = event.changedTouches[0],
              origin = touchOrigin.current;
            touchOrigin.current = null;
            if (!touch || !origin || mode !== "image" || views.length < 2)
              return;
            const horizontal = touch.clientX - origin.x,
              vertical = touch.clientY - origin.y;
            if (
              Math.abs(horizontal) > 60 &&
              Math.abs(horizontal) > Math.abs(vertical) * 1.4
            )
              step(horizontal > 0 ? -1 : 1);
          }}
        >
          {mode === "video" && media?.video ? (
            <video
              src={media.video}
              poster={views[0].src}
              controls
              playsInline
              preload="none"
              aria-label={product.name + " product video"}
              onError={() => {
                setMediaError(true);
                select(0);
              }}
              className="h-full w-full object-contain"
            />
          ) : mode === "spin" && media?.spinFrames?.length ? (
            <Image
              src={media.spinFrames[frame]}
              alt={product.name + ", rotation frame " + (frame + 1)}
              fill
              sizes="55vw"
              className="object-contain"
              onError={() => {
                setMediaError(true);
                select(0);
              }}
            />
          ) : (
            <>
              <button
                className={"lens" + (large ? " big" : "")}
                aria-pressed={large}
                aria-label={"Zoom " + product.name}
                onClick={(e) => {
                  if (e.detail === 0) e.currentTarget.style.removeProperty("--focus");
                  else if (!large) setZoomOrigin(e);
                  setLarge(!large);
                }}
                onPointerMove={(e) => {
                  if (large && e.pointerType !== "touch") setZoomOrigin(e);
                }}
              >
                <Image
                  key={active}
                  src={view.src}
                  alt={product.name + ", " + view.name}
                  fill
                  priority={active === 0}
                  sizes="(max-width:680px) 100vw, 55vw"
                  className="pop"
                  style={{
                    transform: "scale(" + view.scale + ")",
                    transformOrigin: large
                      ? "var(--focus, center)"
                      : view.origin,
                  }}
                />
              </button>
              {!!product.discountPercentage && active === 0 && (
                <span className="tag">−{product.discountPercentage}%</span>
              )}
              <DialogTrigger asChild>
                <button
                  className="expand"
                  aria-label="Expand photo"
                  onClick={() => setScale(1)}
                >
                  <Expand size={20} />
                </button>
              </DialogTrigger>
              <div className="photo-meta row split" aria-live="polite">
                <span>{view.name}</span>
                <strong>
                  {String(active + 1).padStart(2, "0")} /{" "}
                  {String(views.length).padStart(2, "0")}
                </strong>
              </div>
            </>
          )}
        </div>
        <div
          className="thumbs"
          role="group"
          aria-label="Choose product media"
          onKeyDown={imageKeys}
        >
          {thumbs}
          {views.length > 1 && (
            <>
              <button
                className="direction"
                data-step="-1"
                onClick={() => step(-1)}
                aria-label="Previous gallery image"
              >
                <ChevronLeft />
              </button>
              <button
                className="direction"
                onClick={() => step(1)}
                aria-label="Next gallery image"
              >
                <ChevronRight />
              </button>
            </>
          )}
          {media?.video && (
            <Button
              variant="outline"
              aria-pressed={mode === "video"}
              onClick={() => {
                setMediaError(false);
                setMode("video");
              }}
            >
              <Play /> Video
            </Button>
          )}
          {!!media?.spinFrames?.length && (
            <Button
              variant="outline"
              aria-pressed={mode === "spin"}
              onClick={() => {
                setMediaError(false);
                setMode("spin");
              }}
            >
              <Rotate3D />
              360° view
            </Button>
          )}
        </div>

        {mediaError && (
          <p role="status" className="mt-3 text-xs ">
            The configured media is unavailable. Browse the product images
            instead.
          </p>
        )}
        {mode === "spin" && !!media?.spinFrames?.length && (
          <label className="forge-gallery-rotation">
            Rotate the product
            <input
              type="range"
              min="0"
              max={media.spinFrames.length - 1}
              value={frame}
              aria-valuetext={`Frame ${frame + 1} of ${media.spinFrames.length}`}
              onChange={(event) => setFrame(Number(event.target.value))}
            />
          </label>
        )}
      </div>

      <DialogContent
        className="forge-gallery-dialog max-w-[95vw] sm:max-w-4xl"
        onKeyDown={imageKeys}
      >
        <DialogHeader>
          <DialogTitle>{product.name}</DialogTitle>
          <DialogDescription>
            Enlarge the image, then scroll to inspect details. Arrow keys change
            images; Escape closes the gallery.
          </DialogDescription>
        </DialogHeader>
        <div
          className="forge-gallery-zoom-stage"
          role="region"
          tabIndex={0}
          aria-label="Enlarged product image, scroll to pan when zoomed"
        >
          <span className="sr-only" role="status">
            {view.name}, image {active + 1} of {views.length}
          </span>
          <div
            key={active}
            className="relative min-h-full overflow-hidden"
            style={{ width: `${scale * 100}%`, height: `${scale * 100}%` }}
          >
            <Image
              src={view.src}
              alt={`${product.name}, enlarged view ${active + 1} of ${views.length}`}
              fill
              sizes="90vw"
              className="object-contain"
              style={{
                transform: "scale(" + view.scale + ")",
                transformOrigin: view.origin,
              }}
            />
          </div>
        </div>
        <div className="thumbs modal-thumbs">{thumbs}</div>
        <div className="forge-gallery-zoom-controls">
          <Button
            variant="outline"
            size="icon"
            disabled={views.length === 1}
            onClick={() => step(-1)}
            aria-label="Previous product image"
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setScale((value) => Math.max(1, value - 0.5))}
            disabled={scale <= 1}
            aria-label="Zoom out"
          >
            <Minus />
          </Button>
          <span aria-live="polite">{Math.round(scale * 100)}%</span>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setScale((value) => Math.min(3, value + 0.5))}
            disabled={scale >= 3}
            aria-label="Zoom in"
          >
            <Plus />
          </Button>
          <Button
            variant="outline"
            size="icon"
            disabled={views.length === 1}
            onClick={() => step(1)}
            aria-label="Next product image"
          >
            <ChevronRight />
          </Button>
          <Button
            variant="ghost"
            onClick={() => setScale(1)}
            disabled={scale === 1}
          >
            <Maximize size={15} />
            Fit
          </Button>
        </div>
        <p className="forge-gallery-help" aria-live="polite">
          Image {active + 1} of {views.length}
        </p>
      </DialogContent>
    </Dialog>
  );
}
