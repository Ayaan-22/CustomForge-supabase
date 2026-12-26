"use client";
import { Recovery } from "@/components/forge/recovery";
import { useState } from "react";
import { ProductPlaceholder } from "@/components/forge/pending";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  Heart,
  Plus,
  SlidersHorizontal,
  ArrowDownWideNarrow,
  X,
  AlertTriangle,
} from "lucide-react";
import { CollectionPage } from "@/components/forge/collection-page";
import {
  useCollection,
  useListings,
} from "@/components/forge/collection-actions";
import {
  CollectionProduct,
  ListingFallback,
  Thumbnail,
} from "@/components/forge/collection-products";
import { catalogCollections } from "@/components/forge/navigation-categories";
import { salePrice } from "@/lib/product-detail";

function group(category: string) {
  return (
    Object.entries(catalogCollections).find(([, names]) =>
      names.includes(category),
    )?.[0] ?? (category === "Prebuilt PCs" ? category : "Other")
  );
}
function Tray() {
  const { comparison, compare, show } = useCollection();
  if (!comparison.length) return null;
  return (
    <section className="strip night" aria-label="Product comparison">
      <div>
        <strong>Compare</strong>
        <span className="caption">{comparison.length} of 4 selected</span>
      </div>
      <div className="slots">
        {comparison.map((p) => (
          <button
            key={p.id}
            onClick={() => compare(p)}
            aria-label={"Remove " + p.name + " from comparison"}
          >
            <Thumbnail product={p} />
            <i>
              <X className="ico" />
            </i>
          </button>
        ))}
        {Array.from({ length: 4 - comparison.length }, (_, i) => (
          <button
            key={i}
            onClick={() => show({ kind: "picker" })}
            className="blank"
            aria-label="Add product to comparison"
          >
            <Plus className="ico" />
          </button>
        ))}
      </div>
      <button className="under" onClick={() => compare()}>
        Clear all
      </button>
      <Link href="/compare" className="orange">
        Compare now <ArrowRight className="ico" />
      </Link>
    </section>
  );
}
const sorts = ["Saved order", "Price: low to high", "Name: A to Z"];
function Wishlist() {
  const { wishlist, unverified, saved, loading } = useCollection();
  const listings = useListings(unverified || loading ? [] : saved);
  const [filter, setFilter] = useState("");
  const [sort, setSort] = useState(sorts[0]);
  if (loading)
    return (
      <div className="pending-shelf" role="status" aria-busy="true">
        <span className="sr-only">Opening your saved collection…</span>
        {[0, 1, 2].map((i) => (
          <ProductPlaceholder key={i} />
        ))}
      </div>
    );
  if (unverified)
    return (
      <section className="empty">
        <Heart />
        <h2 className="display">Verify your email</h2>
        <p>Verify your email to load and manage your saved gear.</p>
        <Link href="/verify-email" className="orange">
          Open your account <ArrowRight />
        </Link>
      </section>
    );
  if (wishlist.isPaused && !wishlist.data)
    return <Recovery kind="offline" retry={() => void wishlist.refetch()} />;
  if (wishlist.error)
    return (
      <section role="alert" className="empty">
        <AlertTriangle />
        <h2 className="display">Couldn’t load your wishlist</h2>
        <button
          className="orange"
          disabled={wishlist.isFetching}
          onClick={() => wishlist.refetch()}
        >
          {wishlist.isFetching ? "Reconnecting…" : "Try again"}
        </button>
      </section>
    );
  if (!saved.length)
    return (
      <section className="empty">
        <Heart />
        <h2 className="display">Nothing saved yet</h2>
        <p>
          Tap the heart on any product to keep it here for your next upgrade.
        </p>
        <Link className="orange" href="/products">
          Browse products <ArrowRight className="ico" />
        </Link>
      </section>
    );
  const categories = [
    ...new Set(
      listings.flatMap((e) => (e.product ? [e.product.category] : [])),
    ),
  ].sort();
  const groups = ["", ...new Set(categories.map(group))];
  const active =
    groups.includes(filter) || categories.some((c) => "cat:" + c === filter)
      ? filter
      : "";
  const visible = listings.filter(
    ({ product: p }) =>
      !active ||
      (p && (active === "cat:" + p.category || active === group(p.category))),
  );
  if (sort !== sorts[0])
    visible.sort(({ product: a }, { product: b }) =>
      !a
        ? b
          ? 1
          : 0
        : !b
          ? -1
          : sort === sorts[1]
            ? salePrice(a) - salePrice(b)
            : a.name.localeCompare(b.name),
    );
  const pending = listings.filter((e) => e.query.isFetching).length;
  const failed = listings.filter(
    (e) => !e.product && (!e.query.isPending || e.query.isPaused),
  ).length;
  return (
    <>
      <div className="tools row split">
        <div className="cats row">
          {groups.map((g) => (
            <button
              key={g}
              aria-pressed={active === g}
              onClick={() => setFilter(g)}
            >
              {g || "All items"}{" "}
              <small>
                {g
                  ? listings.filter(
                      (e) => e.product && group(e.product.category) === g,
                    ).length
                  : saved.length}
              </small>
            </button>
          ))}
        </div>
        <div className="row selectors">
          <label className="picklabel">
            <SlidersHorizontal className="ico" />
            <span>
              {active.startsWith("cat:") ? (
                active.slice(4)
              ) : (
                <>
                  <span className="large-label">Category</span>
                  <span className="small-label">{active || "All items"}</span>
                </>
              )}
            </span>
            <ChevronDown className="ico" />
            <select
              aria-label="Category"
              value={active}
              onChange={(e) => setFilter(e.target.value)}
            >
              {groups.map((g) => (
                <option key={g} value={g}>
                  {g || "All items"}
                </option>
              ))}
              <optgroup label="Categories">
                {categories.map((c) => (
                  <option value={"cat:" + c} key={c}>
                    {c}
                  </option>
                ))}
              </optgroup>
            </select>
          </label>
          <label className="picklabel">
            <ArrowDownWideNarrow className="ico" />
            {sort}
            <ChevronDown className="ico" />
            <select
              aria-label="Sort wishlist"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              {sorts.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <p role="status" className={active && failed ? "explain" : "sr-only"}>
        {pending
          ? "Refreshing " + pending + " items…"
          : visible.length + " items shown."}
        {failed > 0
          ? " " + failed + " need attention. Select All items to review them."
          : ""}
      </p>
      <div className="cards appear" key={active + sort}>
        {visible.map((e) =>
          e.product ? (
            <CollectionProduct key={e.id} product={e.product} />
          ) : (
            <ListingFallback key={e.id} entry={e} />
          ),
        )}
      </div>
    </>
  );
}
export default function WishlistPage() {
  return (
    <CollectionPage>
      <Wishlist />
      <Tray />
    </CollectionPage>
  );
}
