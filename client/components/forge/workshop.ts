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
      "/profile",
      "/profile/edit",
      "/profile/change-password",
      "/profile/security",
      "/addresses",
      "/addresses/new",
      "/orders",
      "/payment-methods",
      "/login",
      "/register",
      "/forgot-password",
      "/verify-email",
    ].includes(path) ||
    /^\/(products|orders|verify-email|reset-password)\/[^/]+$/.test(path) ||
    /^\/orders\/[^/]+\/payment$/.test(path)
  );
}
