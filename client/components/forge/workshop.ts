export function isWorkshopRoute(path: string) {
  return (
    ["/", "/products", "/search", "/deals", "/cart"].includes(path) ||
    /^\/products\/[^/]+$/.test(path)
  );
}
