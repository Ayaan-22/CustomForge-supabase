"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, RotateCw } from "lucide-react";
import { RequestError } from "@/lib/query-result";
import { ForgeBot } from "./forge-bot";

export function StateTitle({ children }: { children: React.ReactNode }) {
  return (
    <h1 className="state-title">
      {children}
      <svg viewBox="0 0 300 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M1 17Q137 -10 283 6L277 7L300 13L284 12L291 16Q133 6 13 24L19 20L0 23L9 19ZM18 12Q151 -9 269 4Q151 -5 18 15Z"
        />
      </svg>
    </h1>
  );
}

const screens = {
  lost: [
    "404 / Page not found",
    "Off the map.",
    "That page moved or the link is broken. Let’s get you back to the shop.",
    "Back home",
    "/",
    "Shop all gear",
    "/products",
  ],
  offline: [
    "Connection lost",
    "You’re offline.",
    "Check your connection and try again. We’ll refresh this page when you reconnect.",
    "Reconnect",
  ],
  server: [
    "500 / Server error",
    "We hit a snag.",
    "We couldn’t load the store. Give it a moment and try again.",
    "Try again",
    null,
    "Back home",
    "/",
  ],
  unavailable: [
    "Store unavailable",
    "We hit a snag.",
    "We couldn’t reach the store. Check your connection and try again.",
    "Try again",
    null,
    "Back home",
    "/",
  ],
  down: [
    "503 / Maintenance",
    "Quick pit stop.",
    "The store is temporarily unavailable. Check back in a few minutes.",
    "Check again",
  ],
  timeout: [
    "Request timed out",
    "Still waiting?",
    "This took too long to load. Try again without losing your place.",
    "Try again",
    null,
    "All products",
    "/products",
  ],
  forbidden: [
    "403 / Access denied",
    "Private area.",
    "This account can’t open that page. Switch accounts or head back to your dashboard.",
    "Switch account",
    "/login",
    "My account",
    "/profile",
  ],
  session: [
    "Session expired",
    "Sign in again.",
    "Your session ended. Sign in to pick up where you left off.",
    "Sign in",
    "/login",
    "View bag",
    "/cart",
  ],
  missing: [
    "Product unavailable",
    "Gone for now.",
    "This product is no longer listed. Explore the latest gear or check your saved items.",
    "Browse gear",
    "/products",
    "Wishlist",
    "/wishlist",
  ],
  crash: [
    "Page error",
    "Reset this page.",
    "Something interrupted this page. Try opening it again to continue.",
    "Reload page",
    null,
    "Back home",
    "/",
  ],
  builder: [
    "Page error",
    "Reset this page.",
    "Something interrupted the PC Builder. Try opening it again to continue.",
    "Reload builder",
    null,
    "Back home",
    "/",
  ],
} as const;

export function failureKind(error: unknown, offline = false) {
  if (offline) return "offline";
  if (error instanceof RequestError) {
    switch (error.status) {
      case 401:
        return "session";
      case 403:
        return "forbidden";
      case 408:
      case 504:
        return "timeout";
      case 503:
        return "down";
      case 500:
        return "server";
      case 0:
        if (/timed out|timeout/i.test(error.message)) return "timeout";
    }
  }
  return "unavailable";
}

export function Recovery({
  kind,
  retry,
  loginReturn,
  hardNavigation = false,
}: {
  kind: keyof typeof screens;
  retry?: () => void;
  loginReturn?: string;
  hardNavigation?: boolean;
}) {
  const pathname = usePathname();
  const [stillOffline, setStillOffline] = useState(false);
  const [tag, title, message, label, target, alt, other] = screens[kind];
  const href =
    target === "/login"
      ? "/login?redirect=" + encodeURIComponent(loginReturn ?? pathname)
      : target;
  return (
    <section className="forge-state" role="alert" data-kind={kind}>
      <div className="state-scene">
        <div className="state-copy">
          <div className="state-tag">{tag}</div>
          <StateTitle>{title}</StateTitle>
          <p>
            {stillOffline && kind === "offline"
              ? "Still offline. We’ll try again automatically when your connection returns."
              : message}
          </p>
          <div className="state-actions">
            {href ? (
              <Link
                href={href}
                replace={!!loginReturn}
                className="state-primary"
              >
                {label}
                <ArrowRight aria-hidden />
              </Link>
            ) : (
              <button
                type="button"
                className="state-primary"
                onClick={() => {
                  if (kind === "offline" && !navigator.onLine) {
                    setStillOffline(true);
                    return;
                  }
                  if (retry) retry();
                  else window.location.reload();
                }}
              >
                {label}
                <RotateCw aria-hidden />
              </button>
            )}
            {other &&
              (hardNavigation ? (
                <a href={other}>{alt}</a>
              ) : (
                <Link href={other}>{alt}</Link>
              ))}
          </div>
        </div>
        <ForgeBot sad />
      </div>
    </section>
  );
}
