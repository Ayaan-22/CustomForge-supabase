// Keep only IDs in the tab. Re-read listings before displaying prices.
const key = "customforge-recent-products-v1";
export function recentProducts(): string[] {
  try {
    const ids: unknown = JSON.parse(sessionStorage.getItem(key) ?? "[]");
    if (!Array.isArray(ids)) return [];
    return [
      ...new Set(
        ids.filter(
          (id): id is string =>
            typeof id === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(id),
        ),
      ),
    ].slice(0, 8);
  } catch {
    return [];
  }
}
export function rememberView(id: string) {
  try {
    sessionStorage.setItem(
      key,
      JSON.stringify(
        [id, ...recentProducts().filter((v) => v !== id)].slice(0, 8),
      ),
    );
  } catch {
    /* Product pages remain usable without browser storage. */
  }
}
