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

// Unknown URLs use the same storefront chrome as the branded 404.
// The standalone saved-card information page still uses the legacy shell.
export function workshopShell(path: string) {
  return path !== "/payment-methods/new";
}
