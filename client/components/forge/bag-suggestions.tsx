"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { ShoppingBagState } from "@/hooks/use-shopping-bag";
import { requireSuccess } from "@/lib/query-result";
import { bagSuggestions } from "@/lib/product-depth";
import { displayMoney, salePrice } from "@/lib/product-detail";
import { ProductService } from "@/services/product-service";
import { AddItem, BagPhoto, SaveItem } from "./bag-items";

export function BagSuggestions({
  bag,
  close,
}: {
  bag: ShoppingBagState;
  close?: () => void;
}) {
  const [start, setStart] = useState(0);
  const [width, setWidth] = useState(4);
  useEffect(() => {
    if (close) return;
    const measure = () =>
      setWidth(window.innerWidth <= 690 ? 2 : window.innerWidth <= 800 ? 3 : 4);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [close]);
  const query = useQuery({
    queryKey: ["products", "bag-suggestions"],
    staleTime: 120_000,
    queryFn: async () =>
      requireSuccess(
        await ProductService.list({
          availability: "In Stock",
          limit: 40,
          page: 1,
        }),
      ).data ?? [],
  });
  if (query.isError)
    return close ? null : (
      <div className="notice" role="status">
        Couldn’t load suggestions.{" "}
        <button className="under" onClick={() => query.refetch()}>
          Retry
        </button>
      </div>
    );
  if (!query.data) return null;
  const { products, paired } = bagSuggestions(
    bag.items.map((item) => item.product),
    query.data,
  );
  if (!products.length) return null;
  if (close) {
    const p = products[0];
    return (
      <div className="miniadd">
        <h3 className="caps">
          {paired.length ? "Pairs well with" : "More to explore"}
        </h3>
        <div className="row">
          <BagPhoto bag={bag} product={p} sizes="70px" close={close} />
          <div>
            <Link
              className="itemname"
              href={"/products/" + p.id}
              onClick={close}
            >
              {p.name}
            </Link>
            <b>{displayMoney(salePrice(p))}</b>
          </div>
          <AddItem product={p} bag={bag} />
        </div>
      </div>
    );
  }
  const length = products.length;
  const visible = Array.from(
    { length: Math.min(width, length) },
    (_, i) => products[(start + i) % length],
  );
  return (
    <section className="related" aria-label="Suggested products">
      <div className="row split">
        <h2 className="display">
          Round out your <em>setup.</em>
        </h2>
        {length > width && (
          <div className="row">
            <button
              className="pagebtn"
              onClick={() => setStart((start + length - width) % length)}
              aria-label="Previous suggestions"
            >
              <ChevronLeft className="ico" />
            </button>
            <button
              className="pagebtn"
              onClick={() => setStart((start + width) % length)}
              aria-label="Next suggestions"
            >
              <ChevronRight className="ico" />
            </button>
          </div>
        )}
      </div>
      <div className="rack" aria-live="polite">
        {visible.map((p) => {
          const price = salePrice(p);
          const discount =
            p.originalPrice > price
              ? Math.round((1 - price / p.originalPrice) * 100)
              : 0;
          return (
            <article className="tile" key={p.id}>
              <BagPhoto
                product={p}
                bag={bag}
                sizes="(max-width: 690px) 45vw, 24vw"
              />
              <SaveItem product={p} />
              {discount > 0 && <span className="discount">−{discount}%</span>}
              <div className="meta">{p.brand || p.category}</div>
              <Link
                className="itemname"
                href={"/products/" + p.id}
                prefetch={false}
              >
                {p.name}
              </Link>
              <div className="tilebuy row split">
                <div className="row">
                  <strong>{displayMoney(price)}</strong>
                  {discount > 0 && <del>{displayMoney(p.originalPrice)}</del>}
                </div>
                <AddItem product={p} bag={bag} />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
