import { cache } from "react";
import type { Metadata } from "next";
import type { Product } from "@/lib/types";

export const SITE_NAME = "CustomForge";
export const SITE_TITLE = `${SITE_NAME}: Custom Gaming PCs, Parts & Accessories`;
export const SITE_DESCRIPTION =
  "Shop custom gaming PCs, PC components and esports gear at CustomForge. Compare hardware, check build compatibility and create your next gaming setup.";
export const DEFAULT_OG_IMAGE = "/customforge-social.jpg";
const DEFAULT_OG_ALT = `${SITE_NAME} custom gaming PCs and hardware`;

export function getSiteUrl(): string {
  const raw = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined) ||
    (process.env.NODE_ENV !== "production" && process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : undefined) ||
    (process.env.NODE_ENV !== "production" ? "http://localhost:3000" : undefined)
  )?.trim();

  if (!raw) {
    throw new Error(
      "Set NEXT_PUBLIC_SITE_URL to the production HTTPS origin before building the storefront.",
    );
  }

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(
      `Invalid site URL "${raw}". Expected a full origin such as https://shop.example.com.`,
    );
  }

  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
    throw new Error("The production site URL must use HTTPS.");
  }

  return url.origin;
}

export function getBackendOrigin(): string {
  return (process.env.API_BACKEND_URL || "http://localhost:5000")
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/api\/v1$/, "");
}

export function formatMetaDescription(
  raw: string | undefined | null,
  fallback: string,
  maxLength = 160,
): string {
  const normalized = (raw ?? "").replace(/\s+/g, " ").trim();
  if (!normalized) return fallback;
  if (normalized.length <= maxLength) return normalized;
  const sliced = normalized.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  const boundary = lastSpace >= Math.floor(maxLength * 0.6) ? lastSpace : sliced.length;
  return `${sliced.slice(0, boundary).trimEnd()}…`;
}

export function buildPageMetadata({
  title,
  description,
  path,
  index = true,
  follow = true,
}: {
  title: string;
  description: string;
  path: string;
  index?: boolean;
  follow?: boolean;
}): Metadata {
  const fullTitle = `${title} | ${SITE_NAME}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: { index, follow },
    openGraph: {
      type: "website",
      locale: "en_US",
      siteName: SITE_NAME,
      title: fullTitle,
      description,
      url: path,
      images: [
        {
          url: DEFAULT_OG_IMAGE,
          width: 1200,
          height: 630,
          alt: DEFAULT_OG_ALT,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [DEFAULT_OG_IMAGE],
    },
  };
}

export type PublicProductResult =
  | { status: "ok"; product: Product }
  | { status: "not_found"; product: null }
  | { status: "error"; product: null };

export const fetchPublicProductResult = cache(
  async (id: string): Promise<PublicProductResult> => {
    if (!id) return { status: "not_found", product: null };
    try {
      const res = await fetch(
        `${getBackendOrigin()}/api/v1/products/${encodeURIComponent(id)}`,
        {
          next: { revalidate: 300 },
          signal: AbortSignal.timeout(4000),
        },
      );
      if (res.status === 404) {
        return { status: "not_found", product: null };
      }
      if (!res.ok) {
        return { status: "error", product: null };
      }
      const json = (await res.json()) as { success?: boolean; data?: Product };
      if (!json?.data) {
        return { status: "not_found", product: null };
      }
      return { status: "ok", product: json.data };
    } catch {
      return { status: "error", product: null };
    }
  },
);

export async function fetchPublicProduct(id: string): Promise<Product | null> {
  const result = await fetchPublicProductResult(id);
  return result.product;
}

export async function fetchPublicProductsForSitemap(): Promise<Product[]> {
  const pageSize = 200;
  const maxPages = 10;
  const allProducts: Product[] = [];

  for (let page = 1; page <= maxPages; page += 1) {
    try {
      const res = await fetch(
        `${getBackendOrigin()}/api/v1/products?limit=${pageSize}&page=${page}`,
        {
          next: { revalidate: 3600 },
          signal: AbortSignal.timeout(5000),
        },
      );
      if (!res.ok) break;
      const json = (await res.json()) as {
        success?: boolean;
        data?: Product[];
        pagination?: { totalPages?: number; pages?: number };
      };
      const items = Array.isArray(json?.data) ? json.data : [];
      allProducts.push(...items);

      const totalPages =
        json?.pagination?.totalPages ?? json?.pagination?.pages;
      if (
        items.length < pageSize ||
        (typeof totalPages === "number" && page >= totalPages)
      ) {
        break;
      }
    } catch {
      break;
    }
  }

  return allProducts;
}

export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
