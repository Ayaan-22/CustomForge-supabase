"use client";
import { useState, useEffect, useRef, type ReactNode } from "react";
import { PendingRows } from "./pending";
import Link from "next/link";
import {
  ArrowRight,
  ArrowLeftRight,
  ChevronRight,
  ChevronLeft,
  Heart,
  Plus,
  X,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  CollectionContext,
  useCollectionActions,
  useCollection,
  useListings,
} from "./collection-actions";
import { CollectionProduct, Thumbnail } from "./collection-products";
import { recentProducts } from "@/lib/recent-products";
import { ProductService } from "@/services/product-service";
import { requireSuccess } from "@/lib/query-result";
import { displayMoney, salePrice } from "@/lib/product-detail";
import type { Product } from "@/lib/types";
import "@/app/workshop.css";
import "@/app/forge-bag.css";
import "@/app/forge-collections.css";

function PickerRow({ p, remove = false }: { p: Product; remove?: boolean }) {
  const { compare } = useCollection();
  return (
    <button
      className="pickrow"
      aria-label={
        remove
          ? "Remove " + p.name + " from comparison"
          : "Add " + p.name + " to comparison"
      }
      onClick={() => compare(p)}
    >
      <Thumbnail product={p} />
      <span>
        <strong>{p.name}</strong>
        {p.brand}
        {!remove && " · " + displayMoney(salePrice(p))}
      </span>
      {remove ? <X className="ico" /> : <Plus className="ico" />}
    </button>
  );
}

function Picker() {
  const { saved, comparison } = useCollection();
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  const selected = new Set(comparison.map((p) => p.id));
  const favorites = useListings(
    term || page !== 1
      ? []
      : saved.filter((id) => !selected.has(id)).slice(0, 5),
  );
  const picks = favorites.flatMap((e) => (e.product ? [e.product] : []));
  useEffect(() => {
    const timer = setTimeout(() => {
      setTerm(search.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);
  const results = useQuery({
    queryKey: ["products", "comparison-picker", term, page],
    queryFn: () =>
      ProductService.list({ page, limit: 8, q: term || undefined }).then(
        requireSuccess,
      ),
    enabled: term.length !== 1,
  });
  const options =
    results.data?.data?.filter(
      (p) => !selected.has(p.id) && !picks.some((x) => x.id === p.id),
    ) ?? [];
  const pages = Math.ceil((results.data?.pagination?.total ?? 0) / 8);
  return (
    <>
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search by name, brand or spec"
        aria-label="Find a product"
        maxLength={100}
      />
      {search.trim() !== term ? (
        <p role="status">Searching…</p>
      ) : term.length === 1 ? (
        <p>Enter at least two characters.</p>
      ) : (
        <>
          {picks.length > 0 && (
            <>
              <p className="caps">From your wishlist</p>
              {picks.map((p) => (
                <PickerRow key={p.id} p={p} />
              ))}
            </>
          )}
          {results.isPending ? (
            <PendingRows label="Loading products…" />
          ) : results.isError ? (
            <p role="alert">
              Couldn’t load products.{" "}
              <button className="under" onClick={() => results.refetch()}>
                Retry
              </button>
            </p>
          ) : (
            <>
              <p className="caps">Catalog</p>
              {options.length ? (
                options.map((p) => <PickerRow key={p.id} p={p} />)
              ) : (
                <p>No other matches on this page.</p>
              )}
              {pages > 1 && (
                <div className="row split pagepair">
                  <button
                    disabled={page === 1}
                    onClick={() => setPage(page - 1)}
                  >
                    <ChevronLeft />
                    Back
                  </button>
                  <span>
                    {page} / {pages}
                  </span>
                  <button
                    disabled={page >= pages}
                    onClick={() => setPage(page + 1)}
                  >
                    More
                    <ChevronRight />
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}
      <Link href="/products" className="under wide" prefetch={false}>
        Browse all products <ArrowRight size={16} />
      </Link>
    </>
  );
}

function CollectionSheet() {
  const { panel, show, comparison } = useCollection();
  const heading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  return (
    <Sheet
      open={!!panel}
      onOpenChange={(open) => {
        if (!open) show(undefined);
      }}
    >
      <SheetContent
        className="forge-bag bag-sheet collection-ui collection-sheet"
        onOpenAutoFocus={(e) => {
          opener.current =
            document.activeElement instanceof HTMLElement
              ? document.activeElement
              : null;
          if (
            heading.current &&
            (panel?.kind !== "picker" ||
              window.matchMedia("(pointer: coarse)").matches)
          ) {
            e.preventDefault();
            heading.current.focus({ preventScroll: true });
          }
        }}
        onCloseAutoFocus={(e) => {
          if (
            opener.current?.isConnected &&
            !document.querySelector(".forge-mini-cart[data-state=open]")
          ) {
            e.preventDefault();
            opener.current.focus({ preventScroll: true });
          }
        }}
      >
        <div className="drawtop">
          <SheetTitle className="display" ref={heading} tabIndex={-1}>
            {panel?.kind === "quick"
              ? "Quick view"
              : panel?.kind === "full"
                ? "Four selected"
                : "Add product"}
          </SheetTitle>
          <SheetDescription className="sr-only">
            Review product details or edit the comparison.
          </SheetDescription>
        </div>
        <div className="drawbody" key={panel?.kind}>
          {panel?.kind === "quick" && (
            <CollectionProduct product={panel.product} variant="quick" />
          )}
          {panel?.kind === "full" && (
            <>
              <p>Remove one product to make room for another.</p>
              {comparison.map((p) => (
                <PickerRow key={p.id} p={p} remove />
              ))}
              <Link
                href="/compare"
                onClick={() => show(undefined)}
                className="orange wide"
              >
                View comparison <ArrowRight className="ico" />
              </Link>
            </>
          )}
          {panel?.kind === "picker" && <Picker />}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Recent() {
  const [ids, setIds] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const { comparison } = useCollection();
  useEffect(() => {
    setIds(recentProducts());
  }, []);
  const listings = useListings(
    ids.filter((id) => !comparison.some((p) => p.id === id)),
  );
  const products = listings.flatMap((e) => (e.product ? [e.product] : []));
  const n = products.length;
  if (!n) return null;
  return (
    <section className="rail">
      <div className="railhead row split">
        <h2 className="display">Recently viewed</h2>
        {n > 2 && (
          <div className={"cycle row" + (n <= 4 ? " narrow-only" : "")}>
            <button
              aria-label="Previous recently viewed products"
              onClick={() => setIndex((index + n - 1) % n)}
            >
              <ChevronLeft className="ico" />
            </button>
            <button
              aria-label="Next recently viewed products"
              onClick={() => setIndex((index + 1) % n)}
            >
              <ChevronRight className="ico" />
            </button>
          </div>
        )}
      </div>
      <div className="recents appear" key={index}>
        {Array.from(
          { length: Math.min(n, 4) },
          (_, j) => products[(j + index) % n],
        ).map((p) => (
          <CollectionProduct key={p.id} product={p} variant="brief" />
        ))}
      </div>
    </section>
  );
}

export function CollectionPage({
  children,
  matrix = false,
}: {
  children: ReactNode;
  matrix?: boolean;
}) {
  const actions = useCollectionActions();
  const { comparison, saved, loading } = actions;
  const title = matrix ? "Compare" : "Wishlist";
  const count = loading || !actions.wishlist.data ? "…" : saved.length;
  return (
    <CollectionContext.Provider value={actions}>
      <div className="forge-bag collection-ui collection-page">
        <div className="gutter">
          <nav className="crumb" aria-label="Breadcrumb">
            <Link href="/" prefetch={false}>Home</Link>
            <ChevronRight className="ico" />
            <strong>{title}</strong>
          </nav>
          <div className="topline">
            <div className="title">
              <h1 className="display">
                {title}
                <svg className="swoop" viewBox="0 0 300 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M1 17Q137 -10 283 6L277 7L300 13L284 12L291 16Q133 6 13 24L19 20L0 23L9 19ZM18 12Q151 -9 269 4Q151 -5 18 15Z"
                  />
                </svg>
              </h1>
              <span className="tally" aria-live="polite">
                {matrix ? (
                  <>
                    {comparison.length}
                    <small>/4</small>
                  </>
                ) : (
                  count
                )}
              </span>
            </div>
            <Link
              className="black jump"
              href={matrix ? "/wishlist" : "/compare"}
            >
              {matrix ? (
                <>
                  <Heart className="ico" />
                  Wishlist ({count})
                </>
              ) : (
                <>
                  <ArrowLeftRight className="ico" />
                  Compare ({comparison.length})
                </>
              )}
              <ArrowRight className="ico" />
            </Link>
          </div>
          <div className="appear">{children}</div>
          <Recent />
        </div>
      </div>
      <CollectionSheet />
    </CollectionContext.Provider>
  );
}
