"use client";
import { useState, useSyncExternalStore, type CSSProperties } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Plus,
  Minus,
} from "lucide-react";
import { CollectionPage } from "@/components/forge/collection-page";
import {
  useCollection,
  useListings,
} from "@/components/forge/collection-actions";
import {
  CollectionProduct,
  ListingFallback,
} from "@/components/forge/collection-products";
import { comparisonRows, comparisonGroups } from "@/lib/product-comparison";

const phone = "(max-width: 705px)";
function subscribe(update: () => void) {
  const media = window.matchMedia(phone);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}
function Matrix() {
  const { comparison, show, compare, start, setStart } = useCollection();
  const [diff, setDiff] = useState(false);
  const [closed, setClosed] = useState<string[]>([]);
  const small = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(phone).matches,
    () => false,
  );
  const all = useListings(comparison.map((p) => p.id));
  const n = all.length;
  const page = small ? Math.min(start, Math.max(n - 2, 0)) : 0;
  const entries = all.slice(page, page + (small ? 2 : 4));
  const ready = entries.filter((e) => e.product).length;
  const mixed =
    new Set(entries.flatMap((e) => (e.product ? [e.product.category] : [])))
      .size > 1;
  const pair = entries.length < n;
  const showDiff = diff && ready >= 2;
  const rows = comparisonRows(entries.map((e) => e.product));
  const different = rows.filter((r) => r.different);
  const groups = comparisonGroups(showDiff ? different : rows);
  const picker = () => show({ kind: "picker" });
  if (!n)
    return (
      <section className="empty">
        <ArrowLeftRight />
        <h2 className="display">Pick your contenders</h2>
        <p>Add up to four products to see their specs side by side.</p>
        <button className="orange" onClick={picker}>
          Add product <Plus className="ico" />
        </button>
        <Link href="/products" className="under">
          Browse products
        </Link>
      </section>
    );
  return (
    <>
      <div className="tools row split">
        <label className="diff">
          <input
            type="checkbox"
            disabled={ready < 2}
            checked={showDiff}
            onChange={(e) => setDiff(e.target.checked)}
          />
          <i />
          Differences only
        </label>
        <div className="row">
          <button
            className="under clear"
            onClick={() => {
              setDiff(false);
              setClosed([]);
              compare();
            }}
          >
            Clear<span className="word"> all</span>
          </button>
          {n < 4 && (
            <button
              className="addpart"
              aria-label="Add product"
              onClick={picker}
            >
              <Plus className="ico" />
              Add product
            </button>
          )}
        </div>
      </div>
      {pair && (
        <div className="row pagepair">
          <b aria-live="polite">
            Products {page + 1}–{page + 2} of {n}
          </b>
          <div className="row cycle">
            <button
              disabled={!page}
              onClick={() => setStart(page - 1)}
              aria-label="Previous products"
            >
              <ChevronLeft className="ico" />
            </button>
            <button
              disabled={page >= n - 2}
              onClick={() => setStart(page + 1)}
              aria-label="Next products"
            >
              <ChevronRight className="ico" />
            </button>
          </div>
        </div>
      )}
      <div
        className={
          "comparebody " + ["", "one", "two", "three", "four"][entries.length]
        }
        style={{ "--columns": entries.length } as CSSProperties}
        role="table"
        aria-label="Product comparison table"
        aria-describedby="compare-help"
      >
        <div className="match comparehead" role="row" aria-live="polite">
          <div className="corner" role="columnheader">
            <ArrowLeftRight className="ico" />
            <strong>
              {n}
              <span>/4</span>
            </strong>
            <p>Products selected</p>
          </div>
          {entries.map((entry, i) => (
            <div
              key={entry.id}
              role="columnheader"
              className="forge-comparison-product"
            >
              {entry.product ? (
                <CollectionProduct product={entry.product} variant="matrix" />
              ) : (
                <ListingFallback
                  entry={entry}
                  snapshot={comparison[page + i]}
                />
              )}
            </div>
          ))}
        </div>
        <div role="row">
          <div role="cell" aria-colspan={entries.length + 1}>
            <div className="explain" role="status">
              {ready < 2
                ? n < 2
                  ? "Choose one more product to see differences."
                  : "Refresh two products to see differences."
                : different.length +
                  " difference" +
                  (different.length === 1 ? "" : "s") +
                  (pair ? " in this pair" : " across " + ready + " products")}
              {mixed && " · Specifications are grouped by category."}
              {all.some((e) => e.query.isFetching) && " Refreshing details…"}
              {showDiff && !different.length && (
                <span className="sub">
                  The published values match. Missing details still need verification.
                </span>
              )}
            </div>
          </div>
        </div>
        {[...groups].map(([name, items]) => {
          const folded = closed.includes(name);
          return (
            <div role="rowgroup" key={name}>
              <div role="row">
                <div role="columnheader" aria-colspan={entries.length + 1}>
                  <button
                    className="grouphead"
                    aria-expanded={!folded}
                    onClick={() =>
                      setClosed(
                        folded
                          ? closed.filter((t) => t !== name)
                          : closed.concat(name),
                      )
                    }
                  >
                    {name}
                    {folded ? (
                      <Plus className="ico" />
                    ) : (
                      <Minus className="ico" />
                    )}
                  </button>
                </div>
              </div>
              {!folded &&
                items.map((row) => (
                  <div
                    role="row"
                    key={row.key}
                    className={
                      "match specrow" + (row.different ? " delta" : "")
                    }
                  >
                    <b role="rowheader">
                      {row.label}
                      {row.different && (
                        <span className="sr-only">Different</span>
                      )}
                    </b>
                    {row.cells.map((cell, i) => {
                      const { id, query, product } = entries[i];
                      const cls =
                        !product || cell.kind !== "value"
                          ? "quiet"
                          : row.key === "stock"
                            ? cell.text === "In Stock"
                              ? "good"
                              : "off"
                            : "";
                      return (
                        <span role="cell" key={id} className={cls}>
                          {product
                            ? cell.text
                            : query.isPaused
                              ? "Offline"
                              : query.isPending
                                ? "Loading…"
                                : "Unavailable"}
                          {product && cell.kind === "conflict" && (
                            <small>
                              Conflicting listing values. Verify before buying.
                            </small>
                          )}
                        </span>
                      );
                    })}
                  </div>
                ))}
            </div>
          );
        })}
        <div role="row" className="match specrow end">
          <b role="rowheader">Explore</b>
          {entries.map((e, i) => (
            <span role="cell" key={e.id}>
              {e.product ? (
                <Link
                  className="under"
                  href={"/products/" + e.id}
                  aria-label={"View " + e.product.name}
                >
                  View details <ArrowUpRight className="ico" />
                </Link>
              ) : (
                <button
                  className="under"
                  onClick={() => compare(comparison[page + i])}
                >
                  Remove
                </button>
              )}
            </span>
          ))}
        </div>
      </div>
      <p id="compare-help" className="quiet">
        “Not listed” means the catalog can’t confirm that detail. Check
        compatibility before buying.
      </p>
    </>
  );
}
export default function ComparePage() {
  return (
    <CollectionPage matrix>
      <Matrix />
    </CollectionPage>
  );
}
