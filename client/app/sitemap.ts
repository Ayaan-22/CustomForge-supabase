import type { MetadataRoute } from "next";
import { fetchPublicProductsForSitemap, getSiteUrl } from "@/lib/seo";

export const revalidate = 3600;

function safeLastModified(value: string | undefined, fallback: Date): Date {
  if (!value) return fallback;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${siteUrl}/products`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/deals`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${siteUrl}/pc-builder`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${siteUrl}/compare`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.6,
    },
  ];

  const products = await fetchPublicProductsForSitemap();
  const productRoutes: MetadataRoute.Sitemap = products
    .filter((product) => Boolean(product?.id))
    .map((product) => ({
      url: `${siteUrl}/products/${encodeURIComponent(product.id)}`,
      lastModified: safeLastModified(product.updatedAt, now),
      changeFrequency: "daily" as const,
      priority: 0.8,
    }));

  return [...staticRoutes, ...productRoutes];
}
