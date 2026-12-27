"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Search, X } from "lucide-react";
import { ProductImage } from "@/components/forge/product-image";
import { nextSuggestion, rememberSearch } from "@/components/forge/search-types";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/lib/types";

export function CatalogSearch({
  value,
  products,
  total,
  loading,
  failed,
  onSearch,
}: {
  value: string;
  products: Product[];
  total: number;
  loading: boolean;
  failed: boolean;
  onSearch: (query: string, replace: boolean) => void;
}) {
  const [text, setText] = useState(value);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const search = text.trim();
  const pending = loading || value !== search;
  const items = pending || failed ? [] : products.slice(0, 3);
  const visible = open && search.length >= 2;
  // The final choice submits the text as typed, including all matching products.
  const count = items.length ? items.length + 1 : 0;
  const expanded = visible && count > 0;
  const activeId = expanded && active >= 0 && active < count
    ? "catalog-hit-" + active
    : undefined;
  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
  }, [activeId]);
  useEffect(() => {
    clearTimeout(timer.current);
    setText((current) => (current.trim() === value ? current : value));
    setActive(-1);
  }, [value]);
  useEffect(() => {
    const cancel = () => clearTimeout(timer.current);
    window.addEventListener("popstate", cancel);
    return () => {
      cancel();
      window.removeEventListener("popstate", cancel);
    };
  }, []);
  function type(next: string) {
    setText(next);
    setActive(-1);
    setOpen(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onSearch(next.trim(), true), 350);
  }
  function submit(next: string) {
    clearTimeout(timer.current);
    setText(next);
    setOpen(false);
    setActive(-1);
    if (next.length >= 2) rememberSearch(next);
    onSearch(next, false);
    input.current?.blur();
  }
  return (
    <>
      <form
        className="find"
        role="search"
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) {
            setOpen(false);
            setActive(-1);
          }
        }}
        onSubmit={(e) => {
          e.preventDefault();
          submit(search);
        }}
      >
        <div className="sbox">
          <Search size={22} aria-hidden />
          <input
            id="catalog-query"
            ref={input}
            type="text"
            maxLength={200}
            autoComplete="off"
            spellCheck={false}
            value={text}
            placeholder="Search parts, gear, brands..."
            aria-label="Search products"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={expanded}
            aria-controls={expanded ? "catalog-hits" : undefined}
            aria-activedescendant={activeId}
            onChange={(e) => type(e.target.value)}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === "Enter" && visible && items[active]) {
                e.preventDefault();
                submit(items[active].name);
                return;
              }
              if (e.key === "Escape") {
                setActive(-1);
                setOpen(false);
              }
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                setOpen(true);
                setActive((index) =>
                  nextSuggestion(index, count, e.key === "ArrowDown" ? 1 : -1),
                );
              }
            }}
          />
          {text && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                submit("");
                input.current?.focus();
              }}
            >
              <X size={20} />
            </button>
          )}
          <button className="orange" type="submit" aria-label="Show results">
            <ArrowRight />
          </button>
        </div>
        {visible && (
          <div className="suggest">
            {pending || failed || !items.length ? (
              <p role="status">
                {pending
                  ? "Searching…"
                  : failed
                    ? "Search unavailable. Retry below."
                    : "No matches. Try a different search or remove a filter."}
              </p>
            ) : (
              <div id="catalog-hits" role="listbox" aria-label="Suggested products">
                {items.map((p, i) => (
                  <button
                    key={p.id}
                    role="option"
                    tabIndex={-1}
                    aria-selected={i === active}
                    id={"catalog-hit-" + i}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => submit(p.name)}
                  >
                    <ProductImage
                      src={p.images[0] || "/gaming-component.jpg"}
                      width={48}
                      height={38}
                      alt=""
                    />
                    <span>{p.name}</span>
                    <small>
                      {formatPrice(p.finalPrice ?? p.originalPrice)}
                    </small>
                  </button>
                ))}
                <button
                  type="submit"
                  role="option"
                  id={"catalog-hit-" + items.length}
                  tabIndex={-1}
                  aria-selected={active === items.length}
                  onMouseDown={(e) => e.preventDefault()}
                >
                  See all {total} {total === 1 ? "result" : "results"}{" "}
                  <ArrowRight size={18} />
                </button>
              </div>
            )}
          </div>
        )}
      </form>
      {search.length === 1 && (
        <p role="status">Enter at least two characters to search.</p>
      )}
      <div className="hints row">
        <span>Popular</span>
        {["RTX", "Ryzen", "OLED", "Keyboards"].map((term) => (
          <button
            key={term}
            onClick={() => submit(term === "Keyboards" ? "Keyboard" : term)}
          >
            {term}
          </button>
        ))}
      </div>
    </>
  );
}
