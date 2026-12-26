"use client";
import "@/app/workshop.css";
import "@/app/forge-catalog.css";
import "@/app/forge-detail.css";
import "@/app/forge-product-depth.css";
import { Anton } from "next/font/google";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ProductService } from "@/services/product-service";
import { requireSuccess } from "@/lib/query-result";
import { PagePending } from "@/components/forge/pending";
import { failureKind, Recovery } from "@/components/forge/recovery";
import { ProductDetails } from "@/components/forge/product-details";

const display = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--workshop-display",
});

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const client = useQueryClient();
  const queryKey = ["products", id];
  const query = useQuery({
    queryKey,
    queryFn: async () => {
      const response = await ProductService.get(id);
      if (response.error?.status === 404)
        return { ...response, data: null, error: null };
      return requireSuccess(response);
    },
  });

  const product = query.data?.data;
  const retry = () =>
    query.isLoading
      ? void client.resetQueries({ queryKey, exact: true })
      : void query.refetch();
  if (
    (query.isPaused && !product) ||
    query.isError ||
    (query.isLoading && query.failureCount >= 2)
  ) {
    return (
      <Recovery
        kind={failureKind(query.error ?? query.failureReason, query.isPaused)}
        retry={retry}
      />
    );
  }
  if (query.isLoading)
    return (
      <PagePending view="product" message="Loading product…" retry={retry} />
    );
  if (!product) return <Recovery kind="missing" />;
  return (
    <div className={display.variable + " detail-page forge-resolved"}>
      <ProductDetails product={product} key={id} />
    </div>
  );
}
