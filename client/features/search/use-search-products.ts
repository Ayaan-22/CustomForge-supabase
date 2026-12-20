"use client";
import { useQuery } from "@tanstack/react-query";
import { ProductService, type ProductsQuery } from "@/services/product-service";
import { requireSuccess } from "@/lib/query-result";

export function useSearchProducts(query: ProductsQuery) {
  return useQuery({
    queryKey: ["products", "catalog", query],
    queryFn: () => ProductService.list(query).then(requireSuccess),
    placeholderData: (previous) => previous,
    staleTime: 30_000,
  });
}
