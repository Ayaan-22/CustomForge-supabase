"use client";
import { Eye, ArrowUpRight, ShoppingBag } from "lucide-react";
import { ProductImage as Image } from "@/components/forge/product-image";
import Link from "next/link";
import { useRef, useState } from "react";
import type { Product } from "@/lib/types";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { availableUnits } from "@/lib/product-detail";
import { useCart } from "@/hooks/use-cart";
import { formatPrice } from "@/lib/format";
import { announceCartAddition } from "./mini-cart";

export function QuickView({
  product,
  children,
  catalog = false,
  updating = false,
}: React.PropsWithChildren<{ product: Product; catalog?: boolean; updating?: boolean }>) {
  const [open, setOpen] = useState(false);
  const handoff = useRef(false);
  const dialog = useRef<HTMLDivElement>(null);
  const { addToCart, isPending, items, isLoading } = useCart();
  const sold = !availableUnits(product, []);
  const full = !sold && !availableUnits(product, items);
  const pending = isPending(product.id);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          className={catalog ? "peek" : "forge-quick-view"}
          aria-label={`Quick view ${product.name}`}
        >
          <Eye size={catalog ? 18 : 13} />
          {!catalog && "Quick view"}
        </button>
      </DialogTrigger>
      <DialogContent
        ref={dialog}
        className="sm:max-w-2xl max-h-[90dvh] overflow-y-auto"
        onCloseAutoFocus={(event) => {
          if (!handoff.current) return;
          event.preventDefault();
          handoff.current = false;
          announceCartAddition(full ? undefined : product.name);
        }}
      >
        <DialogHeader>
          <DialogTitle>{product.name}</DialogTitle>
          <DialogDescription>
            {product.brand} / {product.category}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="relative aspect-square overflow-hidden rounded-lg">
            <Image
              src={product.images[0] || "/gaming-component.jpg"}
              alt={product.name}
              fill
              sizes="320px"
              className="object-cover"
            />
          </div>
          <div className="flex flex-col justify-center gap-4">
            <p className="text-2xl font-bold">
              {formatPrice(product.finalPrice ?? product.originalPrice)}
            </p>
            <p className="text-sm text-muted-foreground line-clamp-4">
              {product.description}
            </p>
            {children}
            <span className="text-xs text-primary">{product.availability}</span>
            <Button
              disabled={updating || pending || isLoading || sold}
              onClick={async () => {
                try {
                  if (!full) await addToCart(product);
                  // A dismissed quick view must not reopen a drawer after a slow add.
                  if (dialog.current?.dataset.state !== "open") return;
                  handoff.current = true;
                  setOpen(false);
                } catch {
                  /* Cart hook displays the error. */
                }
              }}
            >
              <ShoppingBag />
              {updating ? "Updating…" : pending ? "Adding…" : sold ? "Sold out" : full ? "View bag" : "Add to cart"}
            </Button>
            <Button asChild variant="outline" onClick={() => setOpen(false)}>
              <Link href={`/products/${product.id}`}>
                View full details <ArrowUpRight />
              </Link>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
