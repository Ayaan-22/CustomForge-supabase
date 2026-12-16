import type { Product } from "@/lib/types";

export const SITE_NAME = "CustomForge";
export const SITE_DESCRIPTION =
  "Shop custom gaming PCs, graphics cards, processors, motherboards, and esports peripherals. Build your dream rig with compatibility guidance at CustomForge.";
export const DEFAULT_OG_IMAGE = "/custom-gaming-pc-hero-image.jpg";

export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined) ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined) ||
    "http://localhost:3000";

  return raw.replace(/\/+$/, "");
}

export function getBackendOrigin(): string {
  return (process.env.API_BACKEND_URL || "http://localhost:5000")
    .replace(/\/+$/, "")
    .replace(/\/api\/v1$/, "");
}

export async function fetchPublicProduct(id: string): Promise<Product | null> {
  if (!id) return null;
  try {
    const res = await fetch(
      `${getBackendOrigin()}/api/v1/products/${encodeURIComponent(id)}`,
      {
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(4000),
      },
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { success?: boolean; data?: Product };
    return json?.data ?? null;
  } catch {
    return null;
  }
}

export async function fetchPublicProductsForSitemap(): Promise<Product[]> {
  try {
    const res = await fetch(
      `${getBackendOrigin()}/api/v1/products?limit=200&page=1`,
      {
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!res.ok) return [];
    const json = (await res.json()) as { success?: boolean; data?: Product[] };
    return Array.isArray(json?.data) ? json.data : [];
  } catch {
    return [];
  }
}

export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
