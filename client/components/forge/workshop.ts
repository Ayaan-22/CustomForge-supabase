export function isWorkshopRoute(path: string) {
  return (
    [
      "/",
      "/products",
      "/search",
      "/deals",
      "/cart",
      "/checkout",
      "/pc-builder",
      "/wishlist",
      "/compare",
    ].includes(path) || /^\/(products|orders)\/[^/]+$/.test(path)
  );
}
