"use client";

import { useEffect, useId, useRef, useState } from "react";
import * as Slider from "@radix-ui/react-slider";
import { SlidersHorizontal, Star } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { ProductService } from "@/services/product-service";
import { requireSuccess } from "@/lib/query-result";
import {
  applyCatalogDraft,
  readCatalogDraft,
  selectedCategories,
  setCategories,
  validateCatalogPrices,
  validateCatalogSelections,
  type CatalogFilterDraft,
} from "@/lib/catalog-filters";
import { resetCatalog } from "@/lib/catalog-navigation";
import { categoryEntry } from "@/components/forge/navigation-categories";

const order = [
  "GPU",
  "CPU",
  "Keyboard",
  "Monitor",
  "Prebuilt PCs",
  "RAM",
  "Storage",
  "Headset",
  "Case",
  "Motherboard",
  "Cooler",
  "Power Supply",
];
const rank = (name: string) =>
  order.includes(name) ? order.indexOf(name) : order.length;

function toggle(list: string[], value: string) {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
}
function Check({
  label,
  count,
  checked,
  onChange,
}: {
  label: React.ReactNode;
  count?: number;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label>
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span>{label}</span>
      {count !== undefined && <small>{count}</small>}
    </label>
  );
}

function Budget({
  draft,
  onChange,
  formId,
  onDone,
}: {
  draft: CatalogFilterDraft;
  onChange: (draft: CatalogFilterDraft) => void;
  formId?: string;
  onDone?: () => void;
}) {
  const [min, setMin] = useState(draft.minPrice);
  const [max, setMax] = useState(draft.maxPrice);
  const [submitted, setSubmitted] = useState(false);
  useEffect(() => {
    setMin(draft.minPrice);
    setMax(draft.maxPrice);
    setSubmitted(false);
  }, [draft.minPrice, draft.maxPrice]);
  const low = useRef<HTMLInputElement>(null),
    high = useRef<HTMLInputElement>(null);
  const id = useId();
  const errors = validateCatalogPrices(min, max);
  const ceiling = Math.max(
    2500,
    Math.ceil(
      Math.max(Number(draft.maxPrice) || 0, Number(draft.minPrice) || 0) / 500,
    ) * 500,
  );
  const price = (v: number) => String(Math.round(v * 100) / 100);
  const numbers =
    errors.minPrice || errors.maxPrice
      ? [0, ceiling]
      : [
          Math.min(Number(min), ceiling),
          Math.min(max ? Number(max) : ceiling, ceiling),
        ];
  function apply() {
    setSubmitted(true);
    if (errors.minPrice || errors.maxPrice) {
      const field = (errors.minPrice ? low : high).current;
      field?.closest("details")?.setAttribute("open", "");
      field?.focus();
      return;
    }
    if (changed) onChange({ ...draft, minPrice: min, maxPrice: max });
    onDone?.();
  }
  const changed = min !== draft.minPrice || max !== draft.maxPrice;
  return (
    <details open>
      <summary>Price range</summary>
      <Slider.Root
        className="range"
        min={0}
        max={ceiling}
        step={0.01}
        value={numbers}
        onValueChange={([a, b]) => {
          setMin(a ? price(a) : "");
          setMax(b === ceiling ? "" : price(b));
          setSubmitted(false);
        }}
        onValueCommit={([a, b]) =>
          onChange({
            ...draft,
            minPrice: a ? price(a) : "",
            maxPrice: b === ceiling ? "" : price(b),
          })
        }
      >
        <Slider.Track className="track">
          <Slider.Range className="fill" />
        </Slider.Track>
        <Slider.Thumb className="thumb" aria-label="Minimum price slider" />
        <Slider.Thumb className="thumb" aria-label="Maximum price slider" />
      </Slider.Root>
      <form
        id={formId}
        onSubmit={(e) => {
          e.preventDefault();
          apply();
        }}
        noValidate
      >
        <div className="row money">
          <label>
            $
            <input
              ref={low}
              aria-label="Minimum price in dollars"
              inputMode="decimal"
              placeholder="0"
              value={min}
              aria-invalid={submitted && !!errors.minPrice}
              aria-describedby={id}
              onChange={(e) => setMin(e.target.value)}
            />
          </label>
          <span>–</span>
          <label>
            $
            <input
              ref={high}
              aria-label="Maximum price in dollars"
              inputMode="decimal"
              placeholder="Any"
              value={max}
              aria-invalid={submitted && !!errors.maxPrice}
              aria-describedby={id}
              onChange={(e) => setMax(e.target.value)}
            />
          </label>
        </div>
        <p id={id} role="alert">
          {submitted && (errors.minPrice || errors.maxPrice)}
        </p>
        {changed && !onDone && (
          <button type="submit" className="orange apply-price">
            Apply price
          </button>
        )}
      </form>
    </details>
  );
}

export type FilterProps = {
  params: URLSearchParams;
  facetParams: Record<string, string>;
  categories: string[];
  brands: string[];
  dealsOnly: boolean;
  navigate: (params: URLSearchParams) => void;
  onDone?: () => void;
  formId?: string;
};

export function FilterSidebar({
  params,
  facetParams,
  categories,
  brands,
  dealsOnly,
  navigate,
  onDone,
  formId,
}: FilterProps) {
  const [allBrands, setAllBrands] = useState(false);
  const [allCategories, setAllCategories] = useState(false);
  const [error, setError] = useState("");
  const [featureSearch, setFeatureSearch] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const draft = readCatalogDraft(params);
  const selected = selectedCategories(params);
  const features = (params.get("features") || "")
    .split(",")
    .map((f) => f.trim())
    .filter(Boolean);
  const facets = useQuery({
    queryKey: ["products", "facets", facetParams],
    queryFn: () => ProductService.facets(facetParams).then(requireSuccess),
    staleTime: 30_000,
  });
  const data = facets.data?.data;
  const options = data?.available ? data : undefined;
  const brandOptions = [
    ...new Set([
      ...(draft.brands || []),
      ...(options ? options.brands.map((b) => b.value) : brands),
    ]),
  ].sort((a, b) => a.localeCompare(b));
  const categoryOptions = [...new Set([...categories, ...selected])].sort(
    (a, b) => {
      return rank(a) - rank(b) || a.localeCompare(b);
    },
  );
  const featureOptions = [
    ...new Set([...features, ...(options?.features || []).map((f) => f.value)]),
  ];
  const matchingFeatures = featureOptions.filter((name) =>
    name
      .replaceAll("_", " ")
      .toLowerCase()
      .includes(featureSearch.trim().toLowerCase()),
  );
  const ratingOptions = [
    ...new Set(["4.8", "4.5", "4", "3", "2", "1", draft.minRating]),
  ].filter((n) => n !== "0");
  function commit(next: URLSearchParams) {
    const warning = validateCatalogSelections(readCatalogDraft(next));
    if (
      warning ||
      (next.get("features")?.length ?? 0) > 2000 ||
      (next.get("categories")?.length ?? 0) > 4000 ||
      selectedCategories(next).length > 40
    ) {
      setError(warning || "Select fewer options to apply this filter.");
      return;
    }
    setError("");
    next.set("page", "1");
    navigate(next);
  }
  function apply(updated: CatalogFilterDraft) {
    commit(applyCatalogDraft(params, updated));
  }
  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    commit(next);
  }
  return (
    <aside className="rail" aria-label="Product filters">
      <div className="rail-top row split">
        <h2 className="row">
          <SlidersHorizontal />
          Filters
        </h2>
        <button
          className="link"
          onClick={() => {
            setResetKey((n) => n + 1);
            setFeatureSearch("");
            commit(resetCatalog(params));
          }}
        >
          Reset
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="stock checks">
        <Check
          label="In stock only"
          checked={draft.availability === "In Stock"}
          onChange={() =>
            update(
              "availability",
              draft.availability === "In Stock" ? "" : "In Stock",
            )
          }
        />
        {!dealsOnly && (
          <Check
            label="On sale"
            checked={params.get("discounted") === "true"}
            onChange={() =>
              update(
                "discounted",
                params.get("discounted") === "true" ? "" : "true",
              )
            }
          />
        )}
      </div>
      <details open>
        <summary>Category</summary>
        <div className="checks">
          {categoryOptions.map((name, i) =>
            !allCategories && i >= 11 && !selected.includes(name) ? null : (
              <Check
                key={name}
                label={categoryEntry(name).label}
                checked={selected.includes(name)}
                count={
                  options?.categories?.find((c) => c.value === name)?.count
                }
                onChange={() =>
                  commit(setCategories(params, toggle(selected, name)))
                }
              />
            ),
          )}
          {categoryOptions.length > 11 && (
            <button
              className="link"
              aria-expanded={allCategories}
              onClick={() => setAllCategories(!allCategories)}
            >
              {allCategories
                ? "Show fewer"
                : "All " + categoryOptions.length + " categories +"}
            </button>
          )}
        </div>
      </details>
      <Budget
        key={resetKey}
        draft={draft}
        onChange={apply}
        formId={formId}
        onDone={onDone}
      />
      <details open>
        <summary>Brand</summary>
        <div className="checks">
          {brandOptions.map((name, i) =>
            !allBrands && i >= 6 && !draft.brands?.includes(name) ? null : (
              <Check
                key={name}
                label={name}
                count={options?.brands.find((b) => b.value === name)?.count}
                checked={!!draft.brands?.includes(name)}
                onChange={() =>
                  apply({ ...draft, brands: toggle(draft.brands || [], name) })
                }
              />
            ),
          )}
          {!brandOptions.length && (
            <small>
              {facets.isFetching ? "Loading brands…" : "No matching brands."}
            </small>
          )}
          {brandOptions.length > 6 && (
            <button
              className="link"
              aria-expanded={allBrands}
              onClick={() => setAllBrands(!allBrands)}
            >
              {allBrands
                ? "Show fewer"
                : "All " + brandOptions.length + " brands +"}
            </button>
          )}
        </div>
      </details>
      <details open>
        <summary>Rating</summary>
        <div className="checks">
          {ratingOptions.map((n) => (
            <Check
              key={n}
              label={
                <>
                  <Star size={14} className="stars" fill="currentColor" />
                  {Number(n).toFixed(1)} &amp; up
                </>
              }
              checked={draft.minRating === n}
              onChange={() =>
                update("minRating", draft.minRating === n ? "" : n)
              }
            />
          ))}
        </div>
      </details>
      <details>
        <summary>Specifications</summary>
        {selected.length !== 1 ? (
          <p>Choose one category for specific options.</p>
        ) : options?.specs.length ? (
          options.specs.map((field) => (
            <fieldset key={field.key} className="checks">
              <legend>{field.label}</legend>
              {field.options.map((option) => {
                const current = draft.specs?.[field.key] || [];
                return (
                  <Check
                    key={option.value}
                    label={option.label}
                    count={option.count}
                    checked={current.includes(option.value)}
                    onChange={() =>
                      apply({
                        ...draft,
                        specs: {
                          ...draft.specs,
                          [field.key]: toggle(current, option.value),
                        },
                      })
                    }
                  />
                );
              })}
            </fieldset>
          ))
        ) : (
          <p>
            {facets.isFetching
              ? "Finding specifications…"
              : "No published specifications for this selection."}
          </p>
        )}
      </details>
      <details>
        <summary>Features</summary>
        {(featureOptions.length > 10 || featureSearch) && (
          <input
            type="search"
            className="find-feature"
            placeholder="Find a feature"
            aria-label="Find a feature"
            value={featureSearch}
            onChange={(e) => setFeatureSearch(e.target.value)}
          />
        )}
        <div className="checks feature-options">
          {featureSearch && !matchingFeatures.length && (
            <small>No matching features.</small>
          )}
          {matchingFeatures.map((name) => (
            <Check
              key={name}
              label={name.replaceAll("_", " ")}
              checked={features.includes(name)}
              count={options?.features?.find((f) => f.value === name)?.count}
              onChange={() =>
                update("features", toggle(features, name).join(","))
              }
            />
          ))}
          <Check
            label="Featured gear"
            checked={params.get("isFeatured") === "true"}
            onChange={() =>
              update(
                "isFeatured",
                params.get("isFeatured") === "true" ? "" : "true",
              )
            }
          />
        </div>
      </details>
      <details>
        <summary>Availability</summary>
        <div className="checks">
          {["In Stock", "Preorder", "Out of Stock"].map((value) => (
            <Check
              label={value}
              key={value}
              checked={draft.availability === value}
              onChange={() =>
                update(
                  "availability",
                  draft.availability === value ? "" : value,
                )
              }
            />
          ))}
        </div>
      </details>
      {facets.isError ? (
        <button className="link" onClick={() => facets.refetch()}>
          Retry loading filters
        </button>
      ) : (
        <p className="counts">{data?.reason || data?.scope}</p>
      )}
    </aside>
  );
}
