"use client";
import { useRef, useState } from "react";
import { useCart } from "@/hooks/use-cart";
import { useAuth } from "@/lib/auth-context";
import {
  entries,
  reviewBuild,
  slots,
  verifiedParts,
  type Rig,
} from "@/lib/build-planner";
import { ProductService } from "@/services/product-service";
import { requireSuccess } from "@/lib/query-result";
import { useForgeStore } from "@/lib/forge-store";

export function useBuildBag(rig: Rig) {
  const { user } = useAuth();
  const owner = user?.id ?? "guest";
  const {
    addToCart,
    items,
    isPending,
    isLoading,
    error: cartError,
    retry,
  } = useCart({ inlineErrors: true });
  const [receipt, setReceipt] = useState<{ owner: string; ids: string[] }>({
    owner,
    ids: [],
  });
  const [adding, setAdding] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState("");
  const [reviewed, setReviewed] = useState<Rig>();
  const acknowledged = reviewed?.parts === rig.parts;
  const selected = entries(rig.parts);
  const conflict = reviewBuild(rig.parts).some((c) => c.state === "conflict");
  // Retain successful writes for a retry, even if the cart read failed.
  const added =
    receipt.owner === owner
      ? receipt.ids.filter(
          (id) => cartError || isLoading || items.some((i) => i.id === id),
        )
      : [];
  const done =
    selected.length === slots.length &&
    selected.every((e) => added.includes(e.product.id));
  const busy = isPending() || isLoading || adding;
  function reset(clear = false) {
    setError("");
    setReviewed(undefined);
    if (clear) setReceipt({ owner, ids: [] });
  }
  async function submit() {
    if (
      lock.current ||
      busy ||
      cartError ||
      !acknowledged ||
      done ||
      conflict ||
      selected.length !== slots.length
    )
      return false;
    lock.current = true;
    setAdding(true);
    setError("");
    try {
      // Complete every live read before writing anything to the bag.
      const live = await Promise.all(
        selected.map(
          async ({ product }) =>
            requireSuccess(await ProductService.get(product.id)).data,
        ),
      );
      const { fresh, issue } = verifiedParts(
        rig.parts,
        live.flatMap((p) => (p ? [p] : [])),
      );
      if (useForgeStore.getState().build !== rig.parts)
        throw new Error("Your build changed. Review it before adding.");
      if (issue) {
        useForgeStore.getState().replaceBuild(fresh, rig.name, rig.image);
        throw new Error(issue);
      }
      const completed = new Set(added);
      for (const { product } of entries(fresh)) {
        if (completed.has(product.id)) continue;
        await addToCart(product);
        completed.add(product.id);
        setReceipt({ owner, ids: [...completed] });
      }
      useForgeStore.getState().replaceBuild(fresh, rig.name, rig.image);
      return true;
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Couldn’t add your build. Review the parts in your bag.",
      );
      setReviewed(undefined);
      return false;
    } finally {
      lock.current = false;
      setAdding(false);
    }
  }
  return {
    acknowledged,
    acknowledge: (value: boolean) => setReviewed(value ? rig : undefined),
    added,
    done,
    error,
    cartError,
    retry,
    busy,
    adding,
    reset,
    submit,
  };
}
