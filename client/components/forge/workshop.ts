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
      "/login",
      "/register",
      "/forgot-password",
      "/verify-email",
    ].includes(path) ||
    /^\/(products|orders|verify-email|reset-password)\/[^/]+$/.test(path)
  );
}
