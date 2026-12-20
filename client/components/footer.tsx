"use client";

import { isWorkshopRoute } from "@/components/forge/workshop";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, ShieldCheck, Gamepad2 } from "lucide-react";
import { Brand } from "@/components/forge/brand";

export function Footer() {
  const workshop = isWorkshopRoute(usePathname());
  return (
    <footer
      className={workshop ? "forge-footer workshop-footer" : "forge-footer"}
    >
      <div className="forge-container">
        <div className="forge-footer-top">
          <div className="forge-footer-brand">
            <Link href="/" prefetch={false}>
              <Brand workshop={workshop} />
            </Link>
            {workshop ? (
              <svg
                viewBox="0 0 310 124"
                className="footer-controller"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M0 100Q59 101 79 77T130 89Q170 128 195 102T220 55Q197 29 223 28T236 48" />
                <g transform="rotate(-18 240 80)">
                  <path d="M189 90Q188 43 214 43H265Q285 43 289 81T270 105L255 92H224L204 108Q185 118 189 90Z" />
                  <path d="M210 62h7v9h9v7h-9v9h-7v-9h-9v-7h9z" />
                  <circle cx="255" cy="73" r="3" />
                  <circle cx="275" cy="73" r="3" />
                  <circle cx="265" cy="63" r="3" />
                  <circle cx="265" cy="83" r="3" />
                </g>
              </svg>
            ) : (
              <>
                <p>
                  For the frame chasers. The world builders.
                  <br />
                  The one-more-game crowd.
                  <br />
                  <strong>Forge your advantage.</strong>
                </p>
                <span>
                  <Gamepad2 size={16} /> BUILT BY GAMERS. FOR GAMERS.
                </span>
              </>
            )}
          </div>
          {[
            {
              title: workshop ? "Shop" : "Find your gear",
              links: [
                [
                  workshop ? "Components" : "PC components",
                  "/products?collection=Components",
                ],
                [
                  workshop ? "Gaming gear" : "Gaming peripherals",
                  "/products?collection=Gaming%20gear",
                ],
                ["Prebuilt PCs", "/products?category=Prebuilt%20PCs"],
                ["Deals", "/deals"],
              ],
            },
            {
              title: workshop ? "Build" : "Make it yours",
              links: [
                ["PC builder", "/pc-builder"],
                ["Compare products", "/compare"],
                ["Wishlist", "/wishlist"],
                [
                  workshop ? "All products" : "Explore all products",
                  "/products",
                ],
              ],
            },
            {
              title: workshop ? "Account" : "Your command center",
              links: [
                ["My account", "/profile"],
                ["Order history", "/orders"],
                [workshop ? "Addresses" : "Shipping addresses", "/addresses"],
                ["Security & 2FA", "/profile/security"],
              ],
            },
          ].map((group) => (
            <div key={group.title}>
              <h2>{group.title}</h2>
              <ul>
                {group.links.map(([label, href]) => (
                  <li key={href}>
                    <Link href={href} prefetch={false}>
                      {label}
                      <ArrowUpRight size={13} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="forge-footer-bottom">
          <p>
            © {new Date().getFullYear()} CustomForge
            {!workshop && ". All rights reserved."}
          </p>
          <span>
            <ShieldCheck size={15} /> Secure payments with Stripe
          </span>
          {!workshop && (
            <span className="forge-footer-signature">
              GOOD GEAR. GREAT GAMES.
            </span>
          )}
        </div>
      </div>
    </footer>
  );
}
