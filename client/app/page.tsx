import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Anton } from "next/font/google";
import { ArrowUpRight, Box, Cpu, Headphones, ShieldCheck } from "lucide-react";
import { HeroScene, BuildStory } from "@/components/forge/hero-scene";
import { Reveal } from "@/components/forge/experience";
import { Newsletter } from "@/components/forge/newsletter";
import { DealCountdown } from "@/components/forge/countdown";
import { SetupGallery } from "@/components/forge/setup-gallery";
import {
  HomeCollectionsShelf,
  HomeRecommendationsShelf,
  HomeCommunityShelf,
} from "@/components/forge/home-shelves";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  getSiteUrl,
  serializeJsonLd,
} from "@/lib/seo";

import "./workshop.css";

const display = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--workshop-display",
});

export const metadata: Metadata = {
  title: { absolute: SITE_TITLE },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
};

const categories = [
  ["Graphics cards", "GPU", "gpu"],
  ["Processors", "CPU", "cpu"],
  ["Gaming gear", "Keyboard", "gear"],
  ["Prebuilt PCs", "Prebuilt PCs", "prebuilt"],
  ["Monitors", "Monitor", "monitor"],
  ["Memory & storage", "Storage", "memory"],
];

const brands = [
  {
    name: "NVIDIA",
    mark: (
      <svg viewBox="0 0 48 34" aria-hidden="true">
        <path
          fillRule="evenodd"
          d="M16 1h31v32H16v-5c-7-1-12-6-16-12C4 10 10 7 16 6V1Zm0 5v3C10 10 6 13 4 16c3 5 7 8 12 9v3c10 2 19-1 26-7l-4-3c-7 6-14 9-22 7v-3c-4-1-6-3-8-6 2-3 5-5 8-5V9c8-1 14 2 18 6-4 4-7 6-12 6l-5-7c-2 0-4 1-5 3 1 2 2 3 4 4v-9c7-1 10 2 13 4l-4 2-4-3 3 5c5-1 9-4 11-5-6-6-12-7-19-6V6c11-2 19 2 26 9l-4 3C31 12 25 9 16 11v11c8 2 15-2 19-7-5-4-11-7-19-6V6Z"
        />
      </svg>
    ),
  },
  {
    name: "AMD",
    mark: (
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path d="M0 0h32v32l-9-9V9H9ZM0 13l9-1v11h11l-8 9H0Z" />
      </svg>
    ),
  },
  {
    name: "ASUS",
    mark: (
      <svg viewBox="0 0 126 28" aria-hidden="true">
        <path d="M0 27 13 7h13L12 27ZM13 6l3-5h18v5Zm11 2 10 1v18H24ZM36 6q2-5 8-5h22v5ZM36 9l22 2q8 1 8 8t-8 8H36v-6h18q3 0 0-3l-12-2q-6-1-6-7ZM68 1h9v5h-9Zm0 6h9v13h9V7h9v14q0 6-7 6H75q-7 0-7-6ZM86 1h9v5h-9ZM97 6q2-5 8-5h20v5ZM97 7h9q-1 3 3 3l9 1q8 1 8 8t-8 8H97v-6h17q4-2 0-3l-10-2q-7-1-7-9Z" />
      </svg>
    ),
  },
  {
    name: "Corsair",
    mark: (
      <svg viewBox="0 0 38 36" aria-hidden="true">
        <path d="M0 35Q8 23 4 12q11 8 10 18Zm15-5Q17 16 9 6q13 7 15 22Zm11-2Q25 13 15 1q14 8 17 26Zm8-3L28 9q7 5 10 14Z" />
      </svg>
    ),
  },
  { name: "NZXT" },
  { name: "Logitech" },
];

const benefits = [
  {
    icon: ShieldCheck,
    label: "Secure checkout",
    detail: "Protected payments with Stripe",
  },
  {
    icon: Cpu,
    label: "Performance hardware",
    detail: "Hardware for every playstyle",
  },
  {
    icon: Box,
    label: "Order tracking",
    detail: "Order updates in your account",
  },
  {
    icon: Headphones,
    label: "Gaming gear",
    detail: "From the tower to the desktop",
  },
];

export default function HomePage() {
  const siteUrl = getSiteUrl();
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: SITE_NAME,
        url: siteUrl,
        logo: `${siteUrl}/forge-icon.svg`,
        description: SITE_DESCRIPTION,
      },
      {
        "@type": "WebSite",
        name: SITE_NAME,
        url: siteUrl,
        description: SITE_DESCRIPTION,
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${siteUrl}/search?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };

  return (
    <div className={`workshop ${display.variable}`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />

      <section className="workshop-hero">
        <HeroScene />
        <div className="workshop-wrap">
          <h1>
            What’s your
            <br />
            next build?
            <svg viewBox="0 0 400 30" aria-hidden="true">
              <path
                fill="currentColor"
                d="M3 21Q156 -10 360 7l34 6-12 1 16 4-23-1 8 3Q205 6 33 27l6-3-33 5 4-4-9 1zM21 17Q177 -9 334 5Q173 -3 21 19Z"
              />
            </svg>
          </h1>
          <div className="workshop-actions">
            <Link
              className="workshop-button"
              href="/pc-builder"
              prefetch={false}
            >
              Build a PC <ArrowUpRight />
            </Link>
            <Link
              className="workshop-link"
              href="/products?category=Prebuilt%20PCs"
              prefetch={false}
            >
              Shop prebuilt PCs
            </Link>
          </div>
        </div>
      </section>
      <div className="workshop-paper">
        <ul className="workshop-wrap workshop-benefits">
          {benefits.map(({ icon: Icon, label, detail }) => (
            <li key={label} title={detail}>
              <Icon aria-hidden="true" />
              {label}
              <span className="sr-only">. {detail}</span>
            </li>
          ))}
        </ul>
      </div>
      <Reveal>
        <section className="workshop-wrap workshop-section">
          <div className="workshop-heading">
            <h2>Shop by category</h2>
            <Link className="workshop-link" href="/products" prefetch={false}>
              Shop all <ArrowUpRight />
            </Link>
          </div>
          <div className="workshop-categories">
            {categories.map(([name, category, image], index) => (
              <Link
                key={category}
                href={`/products?category=${encodeURIComponent(category)}`}
                prefetch={false}
              >
                <Image
                  src={`/workshop/${image}.webp`}
                  alt=""
                  fill
                  sizes={index === 0 || index === 4
                    ? "(max-width: 700px) 46vw, (max-width: 1680px) 40vw, 670px"
                    : "(max-width: 700px) 46vw, (max-width: 1680px) 26vw, 438px"}
                />
                <span>
                  {name} <ArrowUpRight />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </Reveal>
      <Reveal className="workshop-paper">
        <section className="workshop-wrap workshop-section workshop-featured">
          <div className="workshop-heading">
            <h2>On the workbench</h2>
            <Link className="workshop-link" href="/products" prefetch={false}>
              Shop all <ArrowUpRight />
            </Link>
          </div>
          <HomeCollectionsShelf />
        </section>
      </Reveal>
      <nav aria-label="Shop by brand" className="workshop-wrap workshop-brands">
        {brands.map(({ name, mark }) => (
          <Link key={name} href={`/products?brand=${name}`} prefetch={false}>
            {mark}
            <span className={name === "ASUS" ? "sr-only" : undefined}>
              {name}
            </span>
          </Link>
        ))}
      </nav>
      <BuildStory />
      <Reveal>
        <section className="workshop-wrap workshop-section workshop-favorites">
          <HomeRecommendationsShelf />
        </section>
      </Reveal>
      <Reveal>
        <section className="workshop-deals">
          <Image src="/workshop/keyboard.webp" fill sizes="80vw" alt="" />
          <div className="workshop-wrap">
            <h2>Deals on gear</h2>
            <DealCountdown />
            <Link href="/deals" className="workshop-button" prefetch={false}>
              Explore deals <ArrowUpRight />
            </Link>
          </div>
        </section>
      </Reveal>
      <section id="community" className="workshop-wrap workshop-section">
        <Reveal>
          <SetupGallery />
        </Reveal>
        <HomeCommunityShelf />
      </section>
      <Newsletter />
    </div>
  );
}
