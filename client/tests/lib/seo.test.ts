import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  buildPageMetadata,
  formatMetaDescription,
  getSiteUrl,
  serializeJsonLd,
} from "@/lib/seo";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";

const ORIGINAL_ENV = { ...process.env };

describe("SEO utilities", () => {
  beforeEach(() => {
    process.env = { ...ORIGINAL_ENV };
    vi.restoreAllMocks();
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  describe("getSiteUrl", () => {
    it("falls back to localhost in non-production", () => {
      delete process.env.NEXT_PUBLIC_SITE_URL;
      delete process.env.SITE_URL;
      delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
      delete process.env.VERCEL_URL;
      (process.env as Record<string, string | undefined>).NODE_ENV = "test";

      expect(getSiteUrl()).toBe("http://localhost:3000");
    });

    it("normalizes trailing slashes and paths to origin", () => {
      process.env.NEXT_PUBLIC_SITE_URL = "  https://shop.customforge.gg/store/  ";
      expect(getSiteUrl()).toBe("https://shop.customforge.gg");
    });

    it("requires HTTPS and a configured origin in production", () => {
      (process.env as Record<string, string | undefined>).NODE_ENV = "production";
      delete process.env.NEXT_PUBLIC_SITE_URL;
      delete process.env.SITE_URL;
      delete process.env.VERCEL_PROJECT_PRODUCTION_URL;

      expect(() => getSiteUrl()).toThrow(/NEXT_PUBLIC_SITE_URL/);

      process.env.NEXT_PUBLIC_SITE_URL = "http://shop.customforge.gg";
      expect(() => getSiteUrl()).toThrow(/HTTPS/);

      process.env.NEXT_PUBLIC_SITE_URL = "https://shop.customforge.gg";
      expect(getSiteUrl()).toBe("https://shop.customforge.gg");
    });
  });

  describe("formatMetaDescription", () => {
    it("normalizes whitespace and falls back when empty", () => {
      expect(formatMetaDescription("   ", "Fallback copy")).toBe("Fallback copy");
      expect(formatMetaDescription("Line one\n\n  line two ", "Fallback")).toBe(
        "Line one line two",
      );
    });

    it("truncates long descriptions cleanly at a word boundary", () => {
      const long = "word ".repeat(50).trim();
      const result = formatMetaDescription(long, "Fallback", 40);
      expect(result.length).toBeLessThanOrEqual(40);
      expect(result.endsWith("…")).toBe(true);
      expect(result).not.toContain(" …");
    });
  });

  describe("buildPageMetadata", () => {
    it("populates canonical, Open Graph images, and Twitter card metadata", () => {
      const meta = buildPageMetadata({
        title: "PC Builder",
        description: "Build your custom gaming PC.",
        path: "/pc-builder",
      });

      expect(meta.alternates?.canonical).toBe("/pc-builder");
      expect(meta.openGraph?.title).toBe(`PC Builder | ${SITE_NAME}`);
      expect(meta.openGraph?.images).toEqual([
        expect.objectContaining({ url: DEFAULT_OG_IMAGE, width: 1200, height: 630 }),
      ]);
      expect(meta.twitter).toMatchObject({
        card: "summary_large_image",
        title: `PC Builder | ${SITE_NAME}`,
        description: "Build your custom gaming PC.",
        images: [DEFAULT_OG_IMAGE],
      });
    });
  });

  describe("serializeJsonLd", () => {
    it("escapes < characters to prevent script tag injection", () => {
      const json = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
      expect(json).not.toContain("</script>");
      expect(json).toContain("\\u003c/script>");
    });
  });

  describe("robots & sitemap", () => {
    it("configures robots.txt with sitemap and private route disallows", () => {
      process.env.NEXT_PUBLIC_SITE_URL = "https://shop.customforge.gg";
      const config = robots();
      expect(config.sitemap).toBe("https://shop.customforge.gg/sitemap.xml");
      const rule = Array.isArray(config.rules) ? config.rules[0] : config.rules;
      expect(rule.disallow).toEqual(
        expect.arrayContaining(["/api/", "/cart", "/checkout", "/login"]),
      );
    });

    it("excludes noindex /search from sitemap and handles invalid product dates", async () => {
      process.env.NEXT_PUBLIC_SITE_URL = "https://shop.customforge.gg";
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({
          ok: true,
          json: async () => ({
            success: true,
            data: [
              { id: "gpu-4090", updatedAt: "not-a-date" },
              { id: "cpu-7800x3d", updatedAt: "2026-12-01T00:00:00.000Z" },
            ],
            pagination: { totalPages: 1 },
          }),
        }),
      );

      const entries = await sitemap();
      const urls = entries.map((e) => e.url);

      expect(urls).toContain("https://shop.customforge.gg");
      expect(urls).toContain("https://shop.customforge.gg/products");
      expect(urls).toContain("https://shop.customforge.gg/products/gpu-4090");
      expect(urls).toContain("https://shop.customforge.gg/products/cpu-7800x3d");
      expect(urls).not.toContain("https://shop.customforge.gg/search");

      const gpuEntry = entries.find((e) => e.url.endsWith("/gpu-4090"));
      expect(gpuEntry?.lastModified).toBeInstanceOf(Date);
      expect(Number.isNaN((gpuEntry?.lastModified as Date).getTime())).toBe(false);
    });
  });
});
