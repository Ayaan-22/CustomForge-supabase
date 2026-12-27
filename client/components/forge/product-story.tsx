import Link from "next/link";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import {
  getProductProfile,
  getProductStory,
  getDecisionNote,
} from "@/lib/product-depth";
import { getProductHighlights } from "@/lib/product-highlights";
import type { Product } from "@/lib/types";
import { GpuClearance } from "./gpu-clearance";
import { CompatibilityPanel } from "./compatibility-panel";
import { ProductExtraDetails } from "../product-extra-details";

export function listedWarranty(product: Product) {
  const period = product.pcDetails?.warranty_period;
  return (
    product.warranty?.trim() ||
    (typeof period === "string" ? period.trim() : "")
  );
}
export function ProductStory({ product }: { product: Product }) {
  const story = getProductStory(product);
  const words = story.title.split(" ");
  const split = Math.ceil(words.length / 2);
  return (
    <section className="story night gutter" id="features">
      <div className="caps eyebrow">The upgrade</div>
      <h2 className="display">
        {words.slice(0, split).join(" ")}
        <br />
        <em>{words.slice(split).join(" ")}</em>
      </h2>
      <p>{story.intro}</p>
      <Link href="/pc-builder" className="orange" prefetch={false}>
        Open PC builder <ArrowUpRight />
      </Link>
    </section>
  );
}

export function ProductTechnicalDetails({ product }: { product: Product }) {
  const profile = getProductProfile(product);
  const specs =
    product.specifications?.filter((row) => row.key && row.value) ?? [];
  const highlights = getProductHighlights(product);
  const features = product.features?.filter((value) => value.trim());
  return (
    <section className="block gutter two">
      <div id="specifications">
        <h2 className="display">Under the hood.</h2>
        {product.description?.length > 220 && (
          <p className="note">{product.description}</p>
        )}
        <table className="specs">
          <caption className="sr-only">{product.name} specifications</caption>
          <tbody>
            {specs.map(({ key, value }, i) => (
              <tr key={key + i}>
                <th scope="row">{key}</th>
                <td>{value}</td>
              </tr>
            ))}
            {product.sku && (
              <tr>
                <th scope="row">Model code</th>
                <td>{product.sku}</td>
              </tr>
            )}
          </tbody>
        </table>
        {features?.length ? (
          <details>
            <summary>Listed features</summary>
            <ul>
              {features.map((v, i) => (
                <li key={v + i}>{v}</li>
              ))}
            </ul>
          </details>
        ) : null}
        {highlights.length > 0 && (
          <details>
            <summary>What the specs mean</summary>
            {highlights.map(({ label, value }) => (
              <p key={label}>
                <strong>
                  {label} · {value}
                </strong>
                <br />
                {getDecisionNote(label, profile)}
              </p>
            ))}
          </details>
        )}
        <ProductExtraDetails product={product} />
      </div>
      <div className="fit" id="compatibility">
        <h2 className="display">
          {profile === "gpu" ? "Will it fit?" : "Check your setup."}
        </h2>
        {profile === "gpu" && <GpuClearance product={product} />}
        <Link href="/pc-builder" className="under" prefetch={false}>
          Check {profile === "gpu" ? "the rest of " : ""}my build <ArrowRight />
        </Link>
        <CompatibilityPanel product={product} />
        {profile !== "gpu" && <p>{getProductStory(product).setup}</p>}
        <Link href="/compare" className="under" prefetch={false}>
          Compare published specifications <ArrowRight />
        </Link>
      </div>
    </section>
  );
}
