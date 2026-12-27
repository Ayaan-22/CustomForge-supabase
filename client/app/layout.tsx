import type React from "react";
import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { Analytics } from "@vercel/analytics/next";
import { Anton, Orbitron } from "next/font/google";
import { cn } from "@/lib/utils";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Providers } from "@/components/providers";
import { EmailVerificationBanner } from "@/components/email-verification-banner";
import {
  DEFAULT_OG_IMAGE,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  getSiteUrl,
} from "@/lib/seo";
import "./globals.css";
import "./forge.css";
import "./forge-navigation.css";
import "./forge-controls.css";
import "./forge-cursor.css";
import "./workshop.css";
import "./forge-states.css";
import "./forge-mobile.css";
import { StoreExperience } from "@/components/forge/experience";
import { ComparisonDock } from "@/components/forge/compare-button";

// The shopping bag opens in a portal outside the current route.
const bagDisplay = Anton({ weight: "400", subsets: ["latin"], variable: "--bag-display" });
const orbitron = Orbitron({
  subsets: ["latin"],
  variable: "--font-orbitron",
  display: "swap",
  preload: false,
});

const siteUrl = getSiteUrl();

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  interactiveWidget: "resizes-content",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: SITE_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "custom gaming PC",
    "PC builder",
    "graphics cards",
    "GPU",
    "CPU",
    "gaming hardware",
    "esports peripherals",
    "CustomForge",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: `${SITE_NAME} custom gaming PCs and hardware`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.png?v=2", type: "image/png", sizes: "96x96" },
      { url: "/forge-icon.svg?v=2", type: "image/svg+xml", sizes: "any" },
    ],
  },
  verification: {
    google: "w3PLqfI3bb8034M8-5lJpxxHNua52GjhLcb5C7VgeL8",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={cn(orbitron.variable, bagDisplay.variable, "antialiased dark")}>
      <body className={`font-sans ${GeistSans.variable}`}>
        <Providers>
          <a className="forge-skip" href="#main-content">
            Skip to content
          </a>
          <div className="min-h-dvh flex flex-col">
            <Navbar />
            <ComparisonDock />
            <EmailVerificationBanner />
            <main id="main-content" tabIndex={-1} className="flex-1">
              <StoreExperience>{children}</StoreExperience>
            </main>
            <Footer />
          </div>
          <Sonner position="top-right" mobileOffset={{ top: "calc(16px + env(safe-area-inset-top))" }} />
          {process.env.VERCEL === "1" && <Analytics />}
        </Providers>
      </body>
    </html>
  );
}
