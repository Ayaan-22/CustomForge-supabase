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
    ].includes(path) || /^\/(products|orders)\/[^/]+$/.test(path)
  );
}
