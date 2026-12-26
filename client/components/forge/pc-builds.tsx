import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import { PendingRows } from "./pending";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { ProductService } from "@/services/product-service";
import { requireSuccess } from "@/lib/query-result";
import {
  buildCost,
  entries,
  price,
  slots,
  starterBuilds,
  asList,
  type Rig,
  type Starter,
} from "@/lib/build-planner";
import { categoryFitsSlot } from "@/lib/builder-guidance";
import { displayMoney } from "@/lib/product-detail";
import type { Build } from "@/lib/forge-store";

async function starterProducts() {
  const params = {
    categories: JSON.stringify([...slots, "Cooling", "PSU"]),
    limit: 100,
    availability: "In Stock",
  };
  const first = requireSuccess(await ProductService.list(params));
  const products = first.data ?? [];
  if (products.length < (first.pagination?.total ?? 0)) {
    // A large catalog can put an entire category beyond the first page.
    const missing = slots.filter(
      (slot) => !products.some((p) => categoryFitsSlot(slot, p.category)),
    );
    const rest = await Promise.all(
      missing.map(async (slot) => {
        const categories = [slot, "Cooling", "PSU"].filter((c) =>
          categoryFitsSlot(slot, c),
        );
        return (
          requireSuccess(
            await ProductService.list({
              ...params,
              limit: 8,
              categories: JSON.stringify(categories),
            }),
          ).data ?? []
        );
      }),
    );
    return products.concat(...rest);
  }
  return products;
}
export function StarterBuilds({ preview }: { preview: (r: Starter) => void }) {
  const [start, setStart] = useState(0);
  const products = useQuery({
    queryKey: ["products", "builder", "starters"],
    queryFn: starterProducts,
    staleTime: 180000,
  });
  const suggestions = useMemo(
    () => starterBuilds(products.data ?? []),
    [products.data],
  );
  const count = suggestions.length;
  const visible = Array.from(
    { length: Math.min(count, 3) },
    (_, i) => suggestions[(start + i) % count],
  );
  return (
    <section className="presets">
      <div className="row split">
        <h2 className="display">Starter builds</h2>
        {count > 2 && (
          <div className={"row cycle " + (count === 3 ? "smallOnly" : "")}>
            <button
              aria-label="Previous builds"
              onClick={() => setStart((start + count - 1) % count)}
            >
              <ChevronLeft className="ico" />
            </button>
            <button
              aria-label="Next builds"
              onClick={() => setStart((start + 1) % count)}
            >
              <ChevronRight className="ico" />
            </button>
          </div>
        )}
      </div>
      {products.isPaused && !products.data ? (
        <p className="notice">Starter builds will load when you reconnect.</p>
      ) : products.isLoading ? (
        <PendingRows count={2} label="Finding in-stock parts…" />
      ) : products.isError ? (
        <p className="notice" role="alert">
          Starter builds couldn’t load.{" "}
          <button className="under" onClick={() => products.refetch()}>
            Retry
          </button>
        </p>
      ) : !count ? (
        <p className="notice">
          No starter builds are available right now.{" "}
          <Link href="/products" className="under">
            Browse products
          </Link>
        </p>
      ) : (
        <div className="templates" key={start}>
          {visible.map((s) => {
            const n = entries(s.parts).length;
            return (
              <article className="preset" key={s.name}>
                <button
                  className="scene"
                  aria-label={"Preview " + s.name}
                  onClick={() => preview(s)}
                >
                  <Image
                    src={s.image}
                    fill
                    sizes="(max-width:705px) 46vw, 30vw"
                    alt=""
                  />
                  <span className="caps">{s.tag}</span>
                </button>
                <h3>{s.name}</h3>
                <p>
                  {[
                    s.parts.CPU?.name,
                    s.parts.GPU?.name,
                    n < 8 ? n + " of 8 parts" : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <div className="row split">
                  <b>{displayMoney(buildCost(s.parts))}</b>
                  <button className="under" onClick={() => preview(s)}>
                    View build <ArrowUpRight className="ico" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function PartsList({
  rig,
  edit,
}: {
  rig: Rig;
  edit?: (slot: keyof Build) => void;
}) {
  const list = entries(rig.parts);
  return (
    <>
      <div className="linecheck">
        <b>{rig.name}</b> · {list.length} of 8 parts
      </div>
      {list.map(({ slot, product }) => (
        <div key={slot} className="partline row split">
          {edit ? (
            <button onClick={() => edit(slot)}>{product.name}</button>
          ) : (
            <span>{product.name}</span>
          )}
          <b>{displayMoney(price(product))}</b>
        </div>
      ))}
      <div className="subtotal row split">
        Build total<strong>{displayMoney(buildCost(rig.parts))}</strong>
      </div>
    </>
  );
}
export function CopyParts({ rig }: { rig: Rig }) {
  const [status, setStatus] = useState("");
  const text = asList(rig);
  return (
    <>
      <pre className="listtxt">{text}</pre>
      <div className="stack">
        <button
          className="orange"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              setStatus("Parts list copied.");
            } catch {
              setStatus("Select and copy the parts list above.");
            }
          }}
        >
          Copy list
        </button>
        <p role="status">{status}</p>
      </div>
    </>
  );
}

export function BuilderFAQ() {
  return (
    <section className="faqs">
      <h2 className="display">Builder FAQ</h2>
      <div>
        <details>
          <summary>
            How do compatibility checks work?
            <Plus className="ico" />
          </summary>
          <p>
            We compare published socket, memory, board, storage, cooling, power
            and clearance specifications. Open the check below the tower for
            details. Verify BIOS support, mounting hardware, cable clearance and
            any missing specs with the manufacturers.
          </p>
        </details>
        <details>
          <summary>
            Can I save a build and finish it later?
            <Plus className="ico" />
          </summary>
          <p>
            Yes. Use Save build to name a parts list, even if it’s incomplete.
            Open My builds on this browser to load it or copy the list. Clearing
            site data also clears saved builds.
          </p>
        </details>
        <details>
          <summary>
            Does the price include assembly?
            <Plus className="ico" />
          </summary>
          <p>
            The total covers the components you picked. They go into your bag as
            separate items. Shipping, taxes and promo codes are calculated at
            checkout. For a ready-to-play PC, browse{" "}
            <Link className="under" href="/products?category=Prebuilt%20PCs">
              prebuilt PCs
            </Link>
            .
          </p>
        </details>
      </div>
    </section>
  );
}
