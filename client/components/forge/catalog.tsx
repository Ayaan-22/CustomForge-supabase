"use client";
import "@/app/workshop.css";
import "@/app/forge-catalog.css";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Anton } from "next/font/google";
import { usePathname, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Loader2,
  SlidersHorizontal,
  Tag,
  X,
} from "lucide-react";
import { ProductService } from "@/services/product-service";
import { requireSuccess } from "@/lib/query-result";
import { ProductCard } from "@/components/product-card";
import { FilterSidebar } from "@/components/filter-sidebar";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  catalogFilterChips,
  catalogHref,
  removeCatalogFilter,
} from "@/lib/catalog-filters";
import {
  catalogPageNumbers,
  changeCatalogSearch,
  resetCatalog,
  selectCollection,
} from "@/lib/catalog-navigation";
import { CatalogSearch } from "@/features/search/search-page-content";
import { useSearchProducts } from "@/features/search/use-search-products";
import { catalogCollections, categoryEntry } from "./navigation-categories";
import { PendingBar, ProductPlaceholder, SlowRequest } from "./pending";
import { failureKind, Recovery } from "./recovery";
import { DealCountdown } from "./countdown";

const display = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--workshop-display",
});
const collections = [
  "All products",
  "Components",
  "Gaming gear",
  "Prebuilt PCs",
  "On sale",
];

const compactQuery = "(max-width: 880px)";
function watchGrid(onChange: () => void) {
  const media = window.matchMedia(compactQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

export function Catalog({ dealsOnly = false }: { dealsOnly?: boolean }) {
  const pathname = usePathname();
  const params = new URLSearchParams(useSearchParams());
  const view = params.get("view") === "list" ? "list" : "grid";
  const [filterOpen, setFilterOpen] = useState(false);
  const compact = useSyncExternalStore(
    watchGrid,
    () => window.matchMedia(compactQuery).matches,
    () => false,
  );
  const pageSize = view === "grid" && !compact ? 9 : 6;
  const toolbar = useRef<HTMLDivElement>(null);
  const search = params.get("q")?.trim() || "";
  const collection = params.get("collection");
  const scope =
    collection === "Components" || collection === "Gaming gear"
      ? catalogCollections[collection]
      : null;
  const active = scope
    ? collection
    : params.get("category") === "Prebuilt PCs"
      ? "Prebuilt PCs"
      : params.get("discounted") === "true"
        ? "On sale"
        : "All products";
  const page = Math.max(1, parseInt(params.get("page") || "1", 10) || 1);
  const sort =
    params.get("sort") || (dealsOnly ? "-discount_percentage" : "-created_at");
  const filters = Object.fromEntries(params);
  delete filters.collection;
  delete filters.view;
  if (dealsOnly) filters.discounted = "true";
  if (scope && !filters.category && !filters.categories)
    filters.categories = JSON.stringify(scope);
  if (search.length < 2) delete filters.q;
  const client = useQueryClient();
  const request = {
    ...filters,
    limit: pageSize,
    page,
    sort,
  };
  const products = useSearchProducts(request);
  // A normal refetch joins an initial request during backoff. Let a shopper
  // restart only the active catalog read without clearing filters or other data.
  const retryProducts = () =>
    products.isLoading
      ? void client.resetQueries({
          queryKey: ["products", "catalog", request],
          exact: true,
        })
      : void products.refetch();
  const categories = useQuery({
    queryKey: ["products", "categories"],
    queryFn: () => ProductService.categories().then(requireSuccess),
  });
  const brands = useQuery({
    queryKey: ["products", "brands"],
    queryFn: () => ProductService.brands().then(requireSuccess),
  });
  const items = products.data?.data ?? [];
  const total = products.data?.pagination?.total ?? items.length;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const updating = products.isPlaceholderData;
  const busy = products.isFetching || updating;
  const offline = products.isPaused && (!products.data || updating);
  // A link to the last mobile page may exceed the wider grid's page count.
  useEffect(() => {
    if (busy || !products.isSuccess || page <= pages) return;
    const next = new URLSearchParams(location.search);
    next.set("page", String(pages));
    window.history.replaceState(null, "", catalogHref(pathname, next));
  }, [busy, products.isSuccess, page, pages, pathname]);
  const chips = catalogFilterChips(params);
  if (search)
    chips.unshift({ id: "q", label: "“" + search + "”", keys: ["q"] });
  if (scope && collection)
    chips.unshift({
      id: "collection",
      label: collection,
      keys: ["collection"],
    });
  if (!dealsOnly && params.get("discounted") === "true")
    chips.push({ id: "discounted", label: "On sale", keys: ["discounted"] });
  // Native history integrates with useSearchParams. Keep typing and filter changes local to this client-rendered results view.
  function navigate(next: URLSearchParams, replace = false) {
    const href = catalogHref(pathname, next);
    if (href === location.pathname + location.search) return;
    if (replace) window.history.replaceState(null, "", href);
    else window.history.pushState(null, "", href);
  }
  function switchView(mode: "grid" | "list") {
    if (view === mode) return;
    const next = new URLSearchParams(params);
    if (mode === "list") next.set("view", mode);
    else next.delete("view");
    next.set("page", "1");
    navigate(next);
  }
  function goPage(nextPage: number) {
    const next = new URLSearchParams(params);
    next.set("page", String(nextPage));
    navigate(next);
    toolbar.current?.scrollIntoView({ block: "start" });
  }
  const facetParams = { ...filters };
  for (const key of ["brand", "brands", "specs", "page", "limit", "sort"])
    delete facetParams[key];
  const filtersProps = {
    params,
    facetParams,
    dealsOnly,
    navigate,
    categories: (categories.data?.data ?? []).filter(
      (c) => !scope || scope.includes(c),
    ),
    brands: brands.data?.data ?? [],
  };
  const clear = () => navigate(resetCatalog(params, true));
  const retryFilters = () => {
    if (categories.isError) categories.refetch();
    if (brands.isError) brands.refetch();
  };
  return (
    <div className={`gear-catalog ${display.variable}`}>
      {busy && <PendingBar />}
      <section className="hero night gutter">
        <div className="crumbs row">
          <Link href="/" prefetch={false}>Home</Link>
          <ChevronRight size={13} />
          {dealsOnly ? "Deals" : pathname === "/search" ? "Search" : "Shop all"}
        </div>
        <h1 className="display">
          {dealsOnly ? "Deals on gear" : "Find your gear."}
          <svg className="swash" viewBox="0 0 300 24" aria-hidden>
            <path
              fill="currentColor"
              d="M1 17Q137 -10 283 6L277 7L300 13L284 12L291 16Q133 6 13 24L19 20L0 23L9 19ZM18 12Q151 -9 269 4Q151 -5 18 15Z"
            />
          </svg>
        </h1>
        {dealsOnly && <DealCountdown />}
        <CatalogSearch
          value={search}
          products={items}
          total={total}
          failed={products.isError}
          loading={busy}
          onSearch={(q, replace) => {
            navigate(
              changeCatalogSearch(new URLSearchParams(location.search), q),
              replace,
            );
            if (!replace && q.length >= 2)
              toolbar.current?.scrollIntoView({ block: "nearest" });
          }}
        />
      </section>
      <div className="gutter">
        <nav className="strip" aria-label="Collections">
          {collections
            .filter((c) => !dealsOnly || c !== "On sale")
            .map((c) => (
              <button
                key={c}
                aria-pressed={active === c}
                onClick={() => navigate(selectCollection(params, c))}
              >
                {c === "On sale" && <Tag size={17} />}
                {dealsOnly && c === "All products" ? "All deals" : c}
              </button>
            ))}
        </nav>
        <div className="layout">
          <FilterSidebar {...filtersProps} />
          <div className="results">
            <div className="tools row split" ref={toolbar}>
              <Sheet open={filterOpen} onOpenChange={setFilterOpen}>
                <SheetTrigger asChild>
                  <button className="mobile filteropen">
                    <SlidersHorizontal size={18} /> Filters{" "}
                    {chips.length > 0 && chips.length}
                  </button>
                </SheetTrigger>
                <SheetContent side="right" className="gear-catalog gear-sheet">
                  <SheetTitle className="sr-only">Filter products</SheetTitle>
                  <SheetDescription className="sr-only">
                    Selections update results immediately.
                  </SheetDescription>
                  <FilterSidebar
                    {...filtersProps}
                    formId="drawer-budget"
                    onDone={() => setFilterOpen(false)}
                  />
                  <button
                    type="submit"
                    form="drawer-budget"
                    className="orange apply"
                  >
                    {busy
                      ? "Updating…"
                      : products.isError
                        ? "Close filters"
                        : "Show " +
                          total +
                          (total === 1 ? " product" : " products")}
                  </button>
                </SheetContent>
              </Sheet>
              <h2 className="count">
                <span role="status" aria-atomic="true">
                  {offline || products.isError
                    ? "Catalog unavailable"
                    : updating
                      ? "Updating results…"
                      : products.isLoading
                        ? "Finding gear…"
                        : total + (total === 1 ? " product" : " products")}
                </span>
                {busy && !offline && (
                  <Loader2
                    size={17}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                )}
              </h2>
              <div className="options row">
                <label>
                  <span>Sort by</span>
                  <select
                    aria-label="Sort products"
                    value={sort}
                    onChange={(e) => {
                      const next = new URLSearchParams(params);
                      next.set("sort", e.target.value);
                      next.set("page", "1");
                      navigate(next);
                    }}
                  >
                    <option value="-created_at">Newest arrivals</option>
                    <option value="final_price">Price low to high</option>
                    <option value="-final_price">Price high to low</option>
                    <option value="-discount_percentage">
                      Biggest discount
                    </option>
                    <option value="-rating">Top rated</option>
                    <option value="name">Name A to Z</option>
                  </select>
                </label>
                <div className="views">
                  <button
                    aria-label="Grid view"
                    aria-pressed={view === "grid"}
                    onClick={() => switchView("grid")}
                  >
                    <LayoutGrid size={19} />
                  </button>
                  <button
                    aria-label="List view"
                    aria-pressed={view === "list"}
                    onClick={() => switchView("list")}
                  >
                    <List size={19} />
                  </button>
                </div>
              </div>
            </div>
            {(categories.isError || brands.isError) && (
              <button className="link" onClick={retryFilters}>
                Retry loading filter options
              </button>
            )}
            {chips.length > 0 && (
              <div className="chips" aria-label="Applied filters">
                {chips.map((chip) => (
                  <button
                    key={chip.id}
                    aria-label={"Remove filter: " + chip.label}
                    onClick={() => navigate(removeCatalogFilter(params, chip))}
                  >
                    {chip.category
                      ? categoryEntry(chip.category).label
                      : chip.label}
                    <X size={14} />
                  </button>
                ))}
                <button className="link" onClick={clear}>
                  Clear all
                </button>
              </div>
            )}
            <div className={"items " + view} aria-busy={busy && !offline} data-updating={updating}>
              {offline ||
              products.isError ||
              (products.isLoading && products.failureCount >= 2) ? (
                <Recovery
                  kind={failureKind(
                    products.error ?? products.failureReason,
                    products.isPaused,
                  )}
                  retry={retryProducts}
                />
              ) : products.isLoading ? (
                <>
                  <SlowRequest retry={retryProducts} />
                  {Array.from({ length: 6 }, (_, i) => (
                    <ProductPlaceholder key={i} />
                  ))}
                </>
              ) : updating && !items.length ? (
                <ProductPlaceholder />
              ) : items.length ? (
                items.map((product) => (
                  <ProductCard
                    catalog
                    key={product.id}
                    product={product}
                    updating={updating}
                    sizes={view === "list"
                      ? "(max-width: 720px) 31vw, 22vw"
                      : "(max-width: 720px) 46vw, (max-width: 880px) 35vw, 23vw"}
                  />
                ))
              ) : (
                <div className="empty">
                  <h2 className="display">No matches.</h2>
                  <p>
                    {search && <>We couldn’t find anything for “{search}”. </>}
                    Try a shorter name or clear your filters.
                  </p>
                  <button
                    className="link"
                    onClick={() =>
                      document
                        .querySelector<HTMLInputElement>(
                          ".gear-catalog .hero input",
                        )
                        ?.focus()
                    }
                  >
                    Search again
                  </button>
                  <button className="orange" onClick={clear}>
                    See all {dealsOnly ? "deals" : "products"}{" "}
                    <ArrowRight size={18} />
                  </button>
                </div>
              )}
            </div>
            {(pages > 1 || page > 1) && (
              <nav className="pages row" aria-label="Catalog pages">
                <button
                  aria-label="Previous page"
                  disabled={page <= 1 || busy}
                  onClick={() => goPage(Math.min(page - 1, pages))}
                >
                  <ChevronLeft size={18} />
                </button>
                {catalogPageNumbers(page, pages).map((n) => (
                  <button
                    key={n}
                    aria-label={"Page " + n}
                    aria-current={n === page ? "page" : undefined}
                    disabled={busy}
                    onClick={() => goPage(n)}
                  >
                    {n}
                  </button>
                ))}
                <button
                  aria-label="Next page"
                  disabled={page >= pages || busy}
                  onClick={() => goPage(page + 1)}
                >
                  <ChevronRight size={18} />
                </button>
              </nav>
            )}
          </div>
        </div>
      </div>
      {!dealsOnly && (
        <section className="promo gutter">
          <h2 className="display">Deals on gear</h2>
          <Link className="darkbtn" href="/deals">
            Explore deals <ArrowUpRight size={20} />
          </Link>
        </section>
      )}
    </div>
  );
}
