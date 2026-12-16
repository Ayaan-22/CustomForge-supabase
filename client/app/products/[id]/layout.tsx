import type { Metadata } from "next";
import type { ReactNode } from "react";
import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  fetchPublicProduct,
  getSiteUrl,
  serializeJsonLd,
} from "@/lib/seo";

type Props = {
  children: ReactNode;
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = await fetchPublicProduct(id);

  if (!product) {
    return {
      title: "Product Details",
      alternates: { canonical: `/products/${encodeURIComponent(id)}` },
    };
  }

  const title = `${product.brand ? `${product.brand} ` : ""}${product.name}`;
  const description =
    product.description?.slice(0, 160) ||
    `Shop ${title} at ${SITE_NAME}.`;
  const image = product.images?.[0] || DEFAULT_OG_IMAGE;
  const url = `/products/${encodeURIComponent(product.id)}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      title: `${title} | ${SITE_NAME}`,
      description,
      url,
      images: [
        {
          url: image,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_NAME}`,
      description,
      images: [image],
    },
  };
}

export default async function ProductDetailLayout({ children, params }: Props) {
  const { id } = await params;
  const product = await fetchPublicProduct(id);
  const siteUrl = getSiteUrl();

  if (!product) {
    return children;
  }

  const price =
    typeof product.finalPrice === "number"
      ? product.finalPrice
      : product.originalPrice;

  const availabilityUrl =
    product.availability === "Out of Stock"
      ? "https://schema.org/OutOfStock"
      : product.availability === "Preorder"
        ? "https://schema.org/PreOrder"
        : "https://schema.org/InStock";

  const productImages = (product.images?.length ? product.images : [DEFAULT_OG_IMAGE]).map(
    (img) => (img.startsWith("http") ? img : `${siteUrl}${img.startsWith("/") ? "" : "/"}${img}`),
  );

  const structuredData: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: siteUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Products",
            item: `${siteUrl}/products`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: product.name,
            item: `${siteUrl}/products/${encodeURIComponent(product.id)}`,
          },
        ],
      },
      {
        "@type": "Product",
        name: product.name,
        description: product.description,
        sku: product.sku,
        image: productImages,
        brand: product.brand
          ? { "@type": "Brand", name: product.brand }
          : undefined,
        category: product.category,
        offers: {
          "@type": "Offer",
          url: `${siteUrl}/products/${encodeURIComponent(product.id)}`,
          priceCurrency: "USD",
          price: Number(price).toFixed(2),
          availability: availabilityUrl,
        },
        ...(product.ratings?.totalReviews > 0
          ? {
              aggregateRating: {
                "@type": "AggregateRating",
                ratingValue: product.ratings.average,
                reviewCount: product.ratings.totalReviews,
              },
            }
          : {}),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      {children}
    </>
  );
}
