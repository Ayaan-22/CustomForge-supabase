import { clearCatalogFilters } from "./catalog-filters";

export function resetCatalog(params: URLSearchParams, clearSearch = false) {
  const next = clearCatalogFilters(params);
  next.delete("discounted");
  if (clearSearch) next.delete("q");
  return next;
}

export function selectCollection(params: URLSearchParams, collection: string) {
  const next = resetCatalog(params, true);
  if (collection === "On sale") next.set("discounted", "true");
  else if (collection === "Prebuilt PCs") next.set("category", collection);
  else if (collection !== "All products") next.set("collection", collection);
  return next;
}

export function changeCatalogSearch(params: URLSearchParams, query: string) {
  const next = new URLSearchParams(params);
  const value = query.trim();
  if (value) next.set("q", value);
  else next.delete("q");
  next.set("page", "1");
  return next;
}

export function catalogPageNumbers(page: number, total: number) {
  const length = Math.min(5, total);
  const start = Math.max(1, Math.min(page - 2, total - length + 1));
  return Array.from({ length }, (_, index) => start + index);
}
