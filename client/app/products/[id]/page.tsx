"use client";
import "@/app/workshop.css";
import "@/app/forge-catalog.css";
import "@/app/forge-detail.css";
import "@/app/forge-product-depth.css";
import { Anton } from "next/font/google";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ProductService } from "@/services/product-service";
import { requireSuccess } from "@/lib/query-result";
import { ProductCardEmpty, ProductCardError } from "@/components/product-card";
import { ProductDetails } from "@/components/forge/product-details";

const display = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--workshop-display",
});

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const query = useQuery({
    queryKey: ["products", id],
    queryFn: async () => {
      const response = await ProductService.get(id);
      if (response.error?.status === 404)
        return { ...response, data: null, error: null };
      return requireSuccess(response);
    },
  });

  const product = query.data?.data;
  return (
    <div className={display.variable + " detail-page"}>
      {query.isLoading ? (
        <div className="detail-placeholder" role="status">
          <span className="sr-only">Loading product…</span>
          <div className="animate-pulse" />
          <div className="animate-pulse" />
        </div>
      ) : query.isError ? (
        <div className="forge-container py-12">
          <ProductCardError
            message={query.error.message}
            onRetry={() => query.refetch()}
          />
        </div>
      ) : !product ? (
        <div className="forge-container py-12">
          <ProductCardEmpty
            title="This upgrade is off the grid."
            description="The product is unavailable or has been removed. Explore the rest of the catalog."
          />
        </div>
      ) : (
        <ProductDetails product={product} key={id} />
      )}
    </div>
  );
}
