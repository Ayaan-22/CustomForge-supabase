import Link from "next/link";
import type { Product } from "@/lib/types";
import { getProductStory } from "@/lib/product-depth";
import { listedWarranty } from "./product-story";

export function ProductFAQ({ product }: { product: Product }) {
  const warranty = listedWarranty(product);
  return (
    <div className="gutter">
      <section className="block qa line" id="questions">
        <div>
          <h2 className="display">Store guide.</h2>
          <p className="note">Setup, orders and warranty.</p>
        </div>
        <div>
          <details open>
            <summary>What should I check before installing?</summary>
            <p>
              {getProductStory(product).setup} Follow the installation guide for
              your model.
            </p>
          </details>
          <details id="support">
            <summary>What does the warranty cover?</summary>
            <p>
              {warranty ? (
                <>
                  <strong>{warranty}</strong>. Confirm coverage, exclusions and
                  the claim process before purchasing.
                </>
              ) : (
                "Warranty terms have not been published for this product. Confirm coverage with the seller before purchasing."
              )}
            </p>
          </details>
          <details>
            <summary>How can I track my order?</summary>
            <p>
              Open{" "}
              <Link className="under" href="/orders" prefetch={false}>
                Order history
              </Link>{" "}
              to see payment confirmation, shipping status and your printable
              invoice.
            </p>
          </details>
          <details>
            <summary>How do payments work?</summary>
            <p>
              Stripe processes card payments at checkout. Review the total and
              delivery address before confirming your order.
            </p>
          </details>
        </div>
      </section>
    </div>
  );
}
