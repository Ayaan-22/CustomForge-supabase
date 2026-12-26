import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PendingRows } from "./pending";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleHelp,
  TriangleAlert,
  Trash2,
} from "lucide-react";
import { ProductImage } from "./product-image";
import { BUILDER_GUIDANCE, builderCatalogs } from "@/lib/builder-guidance";
import {
  available,
  labels,
  partChecks,
  price,
  slots,
} from "@/lib/build-planner";
import { getProductHighlights } from "@/lib/product-highlights";
import type { Build, BuildSlot } from "@/lib/forge-store";
import { ProductService } from "@/services/product-service";
import { requireSuccess } from "@/lib/query-result";
import { displayMoney } from "@/lib/product-detail";
import type { Product } from "@/lib/types";

const limit = 8;
export function PartPicker({
  slot,
  build,
  category,
  chooseCatalog,
  select,
  pick,
  close,
  review,
}: {
  slot: BuildSlot;
  build: Build;
  category?: string;
  chooseCatalog: (name: string) => void;
  select: (product?: Product) => void;
  pick: (slot: BuildSlot) => void;
  close: () => void;
  review: () => void;
}) {
  const [filter, setFilter] = useState("");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState("");
  const [fit, setFit] = useState(false);
  const [pending, setPending] = useState<Product>();
  useEffect(() => {
    const id = setTimeout(() => {
      setTerm(filter.trim());
      if (term !== filter.trim()) setPage(1);
    }, 250);
    return () => clearTimeout(id);
  }, [filter, term]);
  const categories = useQuery({
    queryKey: ["products", "builder", "categories"],
    queryFn: () => ProductService.categories().then(requireSuccess),
    staleTime: 300000,
  });
  const catalogs = builderCatalogs(slot, categories.data?.data ?? []);
  const catalog =
    category && catalogs.includes(category) ? category : (catalogs[0] ?? slot);
  const query = useQuery({
    queryKey: ["products", "builder", slot, catalog, page, term, sort],
    queryFn: () =>
      ProductService.list({
        category: catalog,
        limit,
        page,
        availability: "In Stock",
        q: term || undefined,
        sort: sort || undefined,
      }).then(requireSuccess),
    enabled: !categories.isPending && term.length !== 1,
  });
  const pages = Math.max(
    1,
    Math.ceil((query.data?.pagination?.total ?? 0) / limit),
  );
  const current = build[slot];
  const options = (query.data?.data ?? [])
    .map((product) => {
      const checks = partChecks(build, slot, product);
      const conflict = checks.find((c) => c.state === "conflict");
      const manual =
        checks.length === 0 || checks.some((c) => c.state === "unknown");
      return { product, conflict, manual };
    })
    .filter((o) => !fit || (!o.conflict && !o.manual));
  const step = slots.indexOf(slot);
  const next = [...slots.slice(step + 1), ...slots.slice(0, step)].find(
    (s) => !build[s],
  );
  if (pending)
    return (
      <>
        <p className="about">
          Choosing <b>{pending.name}</b> creates a conflict.
        </p>
        {partChecks(build, slot, pending)
          .filter((c) => c.state === "conflict")
          .map((c) => (
            <div className="notice" key={c.label}>
              {c.detail}
            </div>
          ))}
        <p className="hint">
          You can plan around this part. Resolve all conflicts before adding the
          build to your bag.
        </p>
        <div className="stack">
          <button className="orange" onClick={() => setPending(undefined)}>
            Choose another
          </button>
          <button className="outline" onClick={() => select(pending)}>
            Use part and fix later
          </button>
        </div>
      </>
    );
  return (
    <>
      <div className="partfilter">
        {catalogs.length > 1 && (
          <label className="row split">
            Catalog
            <select
              value={catalog}
              onChange={(e) => {
                chooseCatalog(e.target.value);
                setPage(1);
              }}
            >
              {catalogs.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        )}
        {categories.isError && (
          <p role="alert">
            Alternative catalogs unavailable.{" "}
            <button className="under" onClick={() => categories.refetch()}>
              Retry categories
            </button>
          </p>
        )}
        <input
          type="search"
          placeholder="Search by model or brand"
          aria-label="Search components"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <div className="row split">
          <label className="row">
            <input
              type="checkbox"
              checked={fit}
              onChange={(e) => {
                setFit(e.target.checked);
                setPage(1);
              }}
            />{" "}
            Compatible only
          </label>
          <select
            aria-label="Sort components"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Recommended</option>
            <option value="finalPrice">Price low to high</option>
            <option value="-finalPrice">Price high to low</option>
          </select>
        </div>
        <details className="partguide">
          <summary>
            {catalog} · {BUILDER_GUIDANCE[slot].title}
          </summary>
          <p>{BUILDER_GUIDANCE[slot].detail}</p>
        </details>
        {fit && (
          <p className="hint">
            Showing verified matches on this page. Parts with missing data are
            hidden.
          </p>
        )}
      </div>
      {current && (
        <div className="row split picked">
          <Link className="under" href={"/products/" + current.id}>
            {current.name}
          </Link>
          <button className="toremove" onClick={() => select()}>
            <Trash2 size={15} /> Remove
          </button>
        </div>
      )}
      <div className="choices" aria-busy={query.isFetching}>
        {(categories.isPaused && !categories.data) || (query.isPaused && !query.data) ? (
          <p className="notice" role="status">Parts will load when you reconnect.</p>
        ) : filter.trim() !== term || categories.isPending || query.isLoading ? (
          <PendingRows count={2} label="Loading parts…" />
        ) : term.length === 1 ? (
          <p className="about">Enter at least two characters to search.</p>
        ) : query.error ? (
          <div role="alert" className="notice">
            {query.error.message}{" "}
            <button className="under" onClick={() => query.refetch()}>
              Retry
            </button>
          </div>
        ) : !options.length ? (
          <div className="notice">
            {fit
              ? "No verified matches on this page."
              : "No matching in-stock parts in this catalog."}{" "}
            {term || fit ? (
              <button
                className="under"
                onClick={() => {
                  setFilter("");
                  setFit(false);
                  setPage(1);
                }}
              >
                Clear filters
              </button>
            ) : (
              <Link href="/products" className="under">
                Browse products
              </Link>
            )}
          </div>
        ) : (
          options.map(({ product: p, conflict, manual }) => {
            const delta = current ? price(p) - price(current) : 0;
            const highlights = getProductHighlights(p);
            const detail = "/products/" + p.id;
            const Icon = conflict ? TriangleAlert : manual ? CircleHelp : Check;
            return (
              <article className="pickitem" key={p.id}>
                <div className="row">
                  <Link
                    prefetch={false}
                    href={detail}
                    className="pickpic"
                    aria-label={"View " + p.name}
                  >
                    <ProductImage
                      alt=""
                      fill
                      src={p.images[0] || "/gaming-component.jpg"}
                      sizes="77px"
                    />
                  </Link>
                  <div>
                    <h3>
                      <Link prefetch={false} href={detail}>
                        {p.name}
                      </Link>
                    </h3>
                    <small>
                      {p.brand} ·{" "}
                      {highlights.length
                        ? highlights
                            .map((h) => h.label + " " + h.value)
                            .join(" · ")
                        : "Check specifications manually"}
                    </small>
                    <small>
                      <b>{displayMoney(price(p))}</b>
                      {delta !== 0 &&
                        " (" +
                          (delta > 0 ? "+" : "−") +
                          displayMoney(Math.abs(delta)) +
                          ")"}
                    </small>
                  </div>
                </div>
                <div className="row split">
                  <span
                    className={
                      "flag " + (conflict ? "bad" : manual ? "manual" : "fit")
                    }
                  >
                    <Icon className="ico" />
                    {conflict
                      ? "Conflict"
                      : manual
                        ? "Verify fit"
                        : "No conflicts"}
                  </span>
                  {p.id === current?.id ? (
                    <b>Selected</b>
                  ) : (
                    <button
                      className={conflict ? "outline" : "orange"}
                      disabled={!available(slot, p)}
                      onClick={() => (conflict ? setPending(p) : select(p))}
                    >
                      {!available(slot, p)
                        ? "Unavailable"
                        : conflict
                          ? "Review"
                          : current
                            ? "Swap"
                            : "Select"}
                    </button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>
      {pages > 1 && (
        <nav
          className="row split pickpages"
          aria-label="Builder component pages"
        >
          <button
            disabled={page <= 1 || query.isFetching}
            onClick={() => setPage(page - 1)}
          >
            Previous page
          </button>
          <span>
            {page}/{pages}
          </span>
          <button
            disabled={page >= pages || query.isFetching}
            onClick={() => setPage(page + 1)}
          >
            Next page
          </button>
        </nav>
      )}
      <div className="row split pickpages">
        {step > 0 && (
          <button onClick={() => pick(slots[step - 1])}>
            <ArrowLeft size={16} /> Back
          </button>
        )}
        {next ? (
          <button onClick={() => pick(next)}>
            Next {labels[next].toLowerCase()} <ArrowRight size={16} />
          </button>
        ) : (
          <button onClick={review}>
            Review build <ArrowRight size={16} />
          </button>
        )}
      </div>
      <div className="stack">
        <button className="outline" onClick={close}>
          Back to builder
        </button>
      </div>
    </>
  );
}
