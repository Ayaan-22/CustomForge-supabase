"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { ProductImage } from "./product-image";
import { useCart } from "@/hooks/use-cart";
import { announceCartAddition } from "./mini-cart";
import { availableUnits, displayMoney, salePrice } from "@/lib/product-detail";

import { ProductService } from "@/services/product-service";
import { requireSuccess } from "@/lib/query-result";
import {
  describeComplement,
  getComplementCategories,
  getProductProfile,
} from "@/lib/product-depth";
import type { Product } from "@/lib/types";

export function ProductComplements({ product }: { product: Product }) {
  const section = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const supported = !!getProductProfile(product);
  useEffect(() => {
    if (!supported) return;
    if (!("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "250px" },
    );
    if (section.current) observer.observe(section.current);
    return () => observer.disconnect();
  }, [supported]);

  const query = useQuery({
    queryKey: ["products", product.id, "complements"],
    enabled: supported && visible,
    staleTime: 60_000,
    queryFn: async () => {
      const categories =
        requireSuccess(await ProductService.categories()).data ?? [];
      const targets = getComplementCategories(product, categories);
      const results = await Promise.all(
        targets.map(async (target) => {
          const response = requireSuccess(
            await ProductService.list({
              category: target.category,
              availability: "In Stock",
              limit: 4,
              page: 1,
            }),
          );
          return (response.data ?? [])
            .map((candidate) => describeComplement(product, candidate))
            .filter((candidate) => candidate !== null)
            .slice(0, 2);
        }),
      );
      // Give each complementary category a spot before showing a second item.
      return [0, 1].flatMap((i) =>
        results.flatMap((group) => (group[i] ? [group[i]] : [])),
      );
    },
  });
  if (!supported) return null;

  return (
    <section className="bundle gutter" id="pairs" ref={section}>
      <h2 className="display">Complete your setup.</h2>
      {!visible || query.isLoading ? (
        <div className="bundle-loading animate-pulse" role="status">
          Finding matching gear…
        </div>
      ) : query.isError ? (
        <p role="alert">
          Couldn’t load accessories.{" "}
          <button className="under" onClick={() => query.refetch()}>
            Retry
          </button>
        </p>
      ) : !query.data?.length ? (
        <p>
          No matching extras available.{" "}
          <Link className="under" href="/pc-builder">
            Plan a build <ArrowRight />
          </Link>
        </p>
      ) : (
        <Selection product={product} options={query.data} />
      )}
    </section>
  );
}

type Option = NonNullable<ReturnType<typeof describeComplement>>;

function Selection({
  product,
  options,
}: {
  product: Product;
  options: Option[];
}) {
  const { items, addToCart, isPending, isLoading, error } = useCart({ inlineErrors: true });
  const [chosen, setChosen] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [more, setMore] = useState(false);
  const [details, setDetails] = useState(false);
  const [completed, setCompleted] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const selection = [
    product,
    ...options
      .filter((o) => chosen.includes(o.product.id))
      .map((o) => o.product),
  ];
  const remaining = selection.filter((p) => !completed.includes(p.id));
  const unavailable = remaining.find((p) => !availableUnits(p, items));
  const locked = busy || isPending() || isLoading;
  async function add() {
    if (locked || unavailable || error) return;
    setBusy(true);
    const added = [...completed];
    try {
      for (const p of remaining) {
        await addToCart(p);
        added.push(p.id);
      }
      setCompleted([]);
      setNotice("");
      setChosen([]);
      announceCartAddition();
    } catch {
      setCompleted(added);
      setNotice(
        added.length
          ? added.length +
              " added. Review your bag before retrying the remaining items."
          : "Couldn’t add your selection. Check your bag and retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <p>
        Pick the extras you need for your {product.name}. Confirm compatibility
        before buying.
      </p>
      <div className="additions">
        {options.map(({ product: p }, i) =>
          i >= 3 && !more && !chosen.includes(p.id) ? null : (
            <div className="addition" key={p.id}>
              <Link href={"/products/" + p.id}>
                <ProductImage
                  src={p.images[0] || "/gaming-component.jpg"}
                  width={120}
                  height={120}
                  alt=""
                />
                <span>
                  <b>{p.name}</b>
                  {displayMoney(salePrice(p))}
                </span>
              </Link>
              <label>
                <input
                  type="checkbox"
                  aria-label={"Include " + p.name}
                  checked={chosen.includes(p.id)}
                  disabled={locked || completed.includes(p.id)}
                  onChange={() => {
                    setChosen((prev) =>
                      prev.includes(p.id)
                        ? prev.filter((id) => id !== p.id)
                        : [...prev, p.id],
                    );
                    setNotice("");
                  }}
                />
              </label>
            </div>
          ),
        )}
      </div>
      <div className="row split sum">
        <div className="row">
          <strong aria-live="polite">
            {displayMoney(remaining.reduce((sum, p) => sum + salePrice(p), 0))}
          </strong>
          <span>
            {remaining.length} {remaining.length === 1 ? "item" : "items"}
            {completed.length ? " left" : ""}
          </span>
        </div>
        {completed.length > 0 && (
          <button
            className="under"
            disabled={busy}
            onClick={() => {
              setChosen([]);
              setCompleted([]);
              setNotice("");
            }}
          >
            Reset selection
          </button>
        )}
        <button
          className="black"
          onClick={add}
          disabled={locked || !!unavailable || !!error || !remaining.length}
        >
          <ShoppingBag />
          {busy
            ? "Adding…"
            : completed.length
              ? "Add remaining items"
              : "Add selection to bag"}
        </button>
      </div>
      {notice && (
        <p role="status">
          {notice}{" "}
          <Link className="under" href="/cart">
            Check bag
          </Link>
        </p>
      )}
      {(unavailable || error) && (
        <p role="status">
          {error
            ? "Cart unavailable."
            : unavailable!.name + " has no more units available."}{" "}
          <Link className="under" href="/cart">
            Review bag
          </Link>
        </p>
      )}
      <div className="extra-actions">
        {options.length > 3 && (
          <button
            className="under"
            aria-expanded={more}
            onClick={() => setMore(!more)}
          >
            {more ? "Show fewer" : "All " + options.length + " options"}
          </button>
        )}
        <button
          className="under"
          aria-expanded={details}
          onClick={() => setDetails(!details)}
        >
          {details ? "Hide product details" : "Explore individual products"}
        </button>
      </div>
      {details && (
        <div className="individual">
          {options.map((item) => (
            <div key={item.product.id}>
              <ProductCard product={item.product} />
              <b>{item.status}</b>
              <p>{item.reason}</p>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
