export function isWorkshopRoute(path: string) {
  return (
    ["/", "/products", "/search", "/deals"].includes(path) ||
    /^\/products\/[^/]+$/.test(path)
  );
}
