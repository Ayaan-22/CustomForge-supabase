"use client";
import { createContext, useContext, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { useAuthStore } from "@/lib/auth-store";
import { useForgeStore } from "@/lib/forge-store";
import { useCart } from "@/hooks/use-cart";
import { useToggleWishlist, useWishlist } from "@/hooks/use-wishlist";
import { ProductService } from "@/services/product-service";
import { requireSuccess } from "@/lib/query-result";
import type { Product } from "@/lib/types";

export function useListings(ids: string[]) {
  const queries = useQueries({
    queries: ids.map((id) => ({
      queryKey: ["products", id],
      queryFn: () => ProductService.get(id).then(requireSuccess),
    })),
  });
  return ids.map((id, i) => {
    const query = queries[i];
    // Keep failed columns, but never display persisted prices or stale specs.
    const product = query.isError ? undefined : (query.data?.data ?? undefined);
    return { id, query, product };
  });
}
export type Listing = ReturnType<typeof useListings>[number];
type Panel = { kind: "picker" | "full" } | { kind: "quick"; product: Product };
export function useCollectionActions() {
  const comparison = useForgeStore((s) => s.comparison);
  const toggle = useForgeStore((s) => s.toggleCompare);
  const clear = useForgeStore((s) => s.clearComparison);
  const auth = useAuth();
  const wishlist = useWishlist();
  const saved = [...new Set(wishlist.data?.map((i) => i.productId))];
  const mutation = useToggleWishlist();
  const cart = useCart();
  const [panel, show] = useState<Panel>();
  const [start, setStart] = useState(0);
  const unverified = auth.isAuthenticated && !auth.isEmailVerified;
  async function save(id: string) {
    if (unverified) {
      toast.info("Verify your email to manage your wishlist.");
      return;
    }
    const removing = saved.includes(id);
    try {
      await mutation.toggle(id, removing);
      if (!removing) {
        toast.success("Saved to wishlist");
        return;
      }
      toast("Removed from wishlist", {
        id: "collection-save",
        className: "collection-toast",
        action: {
          label: "Undo",
          onClick: async () => {
            if (auth.user?.id !== useAuthStore.getState().user?.id) return;
            try {
              await mutation.toggle(id, false);
            } catch {
              toast.error("Couldn’t restore that item.");
            }
          },
        },
      });
    } catch {
      toast.error("Couldn’t update your wishlist. Please try again.");
    }
  }
  function compare(p?: Product) {
    const removing = !p || comparison.some((item) => item.id === p.id);
    if (!removing && comparison.length >= 4) {
      show({ kind: "full" });
      return;
    }
    if (p) toggle(p);
    else clear();
    show(undefined);
    if (!removing) {
      setStart(Math.max(0, comparison.length - 1));
      return;
    }
    const next = useForgeStore.getState().comparison;
    if (!p) setStart(0);
    toast(p ? "Removed from comparison" : "Comparison cleared", {
      id: "collection-compare",
      className: "collection-toast",
      action: {
        label: "Undo",
        onClick: () => {
          // Never overwrite a newer selection.
          if (useForgeStore.getState().comparison === next)
            useForgeStore.setState({ comparison });
          else
            toast.info(
              "Your comparison has changed. Add the product again to keep your current picks.",
            );
        },
      },
    });
  }
  return {
    comparison,
    compare,
    wishlist,
    saved,
    save,
    unverified,
    saving: mutation.isLoading,
    loading: auth.isLoading || wishlist.isLoading,
    cart,
    panel,
    show,
    start,
    setStart,
  };
}
export const CollectionContext = createContext<ReturnType<
  typeof useCollectionActions
> | null>(null);
export function useCollection() {
  const ctx = useContext(CollectionContext);
  if (!ctx) throw new Error("Missing collection page");
  return ctx;
}
