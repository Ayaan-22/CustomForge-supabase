export function isWorkshopRoute(path: string) {
  return (
    ["/", "/products", "/search", "/deals", "/cart", "/checkout"].includes(
      path,
    ) || /^\/(products|orders)\/[^/]+$/.test(path)
  );
}
