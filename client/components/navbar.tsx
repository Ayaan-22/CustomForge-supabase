"use client";
import Link from "next/link";
import { workshopShell } from "@/components/forge/workshop";
import { usePathname } from "next/navigation";
import {
  Menu,
  Search,
  Heart,
  User,
  Monitor,
  Zap,
  Wrench,
  GitCompareArrows,
  Package,
  MapPin,
  CreditCard,
  ShieldCheck,
  LogOut,
  LogIn,
  UserPlus,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { useWishlist } from "@/hooks/use-wishlist";
import { Brand } from "@/components/forge/brand";
import { MiniCart } from "@/components/forge/mini-cart";
import {
  NavigationMenus,
  MobileCategoryGroups,
} from "@/components/forge/navigation-menus";
import { SearchField } from "@/components/forge/search-field";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const links = [
  { href: "/products", label: "Shop all", icon: null },
  {
    href: "/products?category=Prebuilt%20PCs",
    label: "Prebuilt PCs",
    icon: Monitor,
  },
  { href: "/pc-builder", label: "PC builder", icon: Wrench },
  { href: "/deals", label: "Deals", icon: Zap },
];
const accountLinks = [
  { href: "/profile", label: "Overview", icon: User },
  { href: "/profile/edit", label: "My profile", icon: User },
  { href: "/orders", label: "My orders", icon: Package },
  { href: "/addresses", label: "Addresses", icon: MapPin },
  { href: "/payment-methods", label: "Payment methods", icon: CreditCard },
  { href: "/profile/security", label: "Security & 2FA", icon: ShieldCheck },
];

function CollectionHeart() {
  const { data } = useWishlist();
  const count = new Set(data?.map((item) => item.productId)).size;
  return (
    <>
      <Heart size={20} className="collection-heart" />
      {count > 0 && <span className="forge-cart-count">{count}</span>}
    </>
  );
}

export function Navbar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const workshop = workshopShell(pathname);
  const [searchOpen, setSearchOpen] = useState(false);
  const [q, setQ] = useState("");
  const [mobile, setMobile] = useState(false);
  // URL reading is deferred so a search field never makes the global shell CSR-only.
  useEffect(() => {
    const syncSearch = () =>
      setQ(
        pathname === "/search"
          ? new URLSearchParams(window.location.search).get("q") || ""
          : "",
      );
    syncSearch();
    setSearchOpen(false);
    setMobile(false);
    window.addEventListener("popstate", syncSearch);
    return () => window.removeEventListener("popstate", syncSearch);
  }, [pathname]);
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        // Keep shortcuts inside the active modal, including portaled sheets.
        if (document.querySelector(
          'dialog[open], [role="dialog"][data-state="open"]:not(.workshop-search), [role="alertdialog"][data-state="open"]',
        )) return;
        if (document.getElementById("catalog-query")) {
          document.getElementById("catalog-query")?.focus();
          return;
        }
        if (workshop && !searchOpen) {
          setSearchOpen(true);
          return;
        }
        Array.from(
          document.querySelectorAll<HTMLInputElement>(".forge-search input"),
        )
          .find((input) => input.offsetWidth > 0)
          ?.focus();
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [workshop, searchOpen]);
  return (
    <>
      {!workshop && (
        <div className="forge-announcement" role="region" aria-label="Store news">
          <span>
            <i className="forge-status-dot" /> BUILT BY GAMERS. FOR YOUR NEXT
            LEVEL.
          </span>
          <Link href="/pc-builder" prefetch={false}>
            Your dream rig starts here <span aria-hidden="true">↗</span>
          </Link>
        </div>
      )}
      <header className={cn("forge-header", workshop && "workshop-header")}>
        <div className="forge-container forge-nav-main">
          <Sheet open={mobile} onOpenChange={setMobile}>
            <SheetTrigger asChild>
              <button
                className="forge-nav-icon md:hidden"
                aria-label="Open navigation"
              >
                <Menu size={22} />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="forge-navigation-sheet">
              <SheetHeader>
                <SheetTitle>
                  <Brand workshop={workshop} />
                </SheetTitle>
                <SheetDescription>
                  Find the gear. Forge your advantage.
                </SheetDescription>
              </SheetHeader>
              <nav
                className="forge-mobile-navigation"
                aria-label="Mobile shop navigation"
              >
                <Button
                  variant="ghost"
                  asChild
                  className="justify-start"
                  onClick={() => setMobile(false)}
                >
                  <Link href="/products" prefetch={false}>
                    Shop all products
                  </Link>
                </Button>
                {workshop && (
                  <>
                    <Button
                      asChild
                      variant="ghost"
                      className="justify-start"
                      onClick={() => setMobile(false)}
                    >
                      <Link href="/wishlist">
                        <Heart /> Wishlist
                      </Link>
                    </Button>
                    <Button
                      asChild
                      variant="ghost"
                      className="justify-start"
                      onClick={() => setMobile(false)}
                    >
                      <Link href="/#community" prefetch={false}>Community</Link>
                    </Button>
                  </>
                )}
                <MobileCategoryGroups
                  open={mobile}
                  onSelect={() => setMobile(false)}
                />
                {links.slice(1).map(({ href, label, icon: Icon }) => (
                  <Button
                    variant="ghost"
                    asChild
                    key={href}
                    className="justify-start"
                    onClick={() => setMobile(false)}
                  >
                    <Link href={href} prefetch={false}>
                      {Icon && <Icon size={18} />} {label}
                    </Link>
                  </Button>
                ))}
                <Button
                  asChild
                  variant="outline"
                  onClick={() => setMobile(false)}
                >
                  <Link href="/compare" prefetch={false}>
                    <GitCompareArrows />
                    Compare products
                  </Link>
                </Button>
              </nav>
            </SheetContent>
          </Sheet>
          <Link href="/" prefetch={false} aria-label="CustomForge home">
            <Brand workshop={workshop} />
          </Link>
          {workshop ? (
            <nav aria-label="Shop navigation" className="workshop-nav">
              <Link href="/pc-builder" prefetch={false}>
                PC Builder
              </Link>
              <Link href="/products?category=Prebuilt%20PCs" prefetch={false}>
                Prebuilt PCs
              </Link>
              <NavigationMenus
                routeKey={pathname}
                compact
                onOpen={() => setSearchOpen(false)}
              />
              <Link href="/deals" prefetch={false}>
                Deals
              </Link>
              <Link href="/#community" prefetch={false}>Community</Link>
            </nav>
          ) : (
            <div className="forge-desktop-search">
              <SearchField
                value={q}
                onChange={setQ}
                onNavigate={() => setMobile(false)}
              />
            </div>
          )}
          <nav className="forge-nav-actions" aria-label="Account and shopping">
            {workshop && (
              <Popover
                open={searchOpen}
                onOpenChange={(open) => {
                  const search = document.getElementById("catalog-query");
                  if (open && search) {
                    search.focus();
                    return;
                  }
                  setSearchOpen(open);
                }}
              >
                <PopoverTrigger asChild>
                  <button
                    className="forge-nav-icon"
                    aria-label="Search products"
                    aria-keyshortcuts="Control+K Meta+K"
                  >
                    <Search size={20} />
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  className="workshop-search"
                  align="end"
                  aria-label="Product search"
                >
                  <SearchField
                    value={q}
                    onChange={setQ}
                    onNavigate={() => setSearchOpen(false)}
                  />
                </PopoverContent>
              </Popover>
            )}
            <Link
              href="/wishlist"
              prefetch={false}
              className="forge-nav-icon relative"
              aria-label="Wishlist"
              aria-current={pathname === "/wishlist" ? "page" : undefined}
            >
              {pathname === "/wishlist" || pathname === "/compare" ? (
                <CollectionHeart />
              ) : (
                <Heart size={20} />
              )}
            </Link>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="forge-nav-icon" aria-label="Account menu">
                  <User size={20} />
                  <span className="hidden xl:inline">
                    {user?.name?.split(" ")[0] || "Account"}
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-64"
                aria-label="Account navigation"
              >
                <DropdownMenuLabel>
                  {user ? "My account" : "Welcome, player"}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {user ? (
                  <>
                    {accountLinks.map(({ href, label, icon: Icon }) => (
                      <DropdownMenuItem asChild key={href}>
                        <Link href={href} prefetch={false}>
                          <Icon aria-hidden="true" />
                          {label}
                        </Link>
                      </DropdownMenuItem>
                    ))}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => void logout()}>
                      <LogOut aria-hidden="true" />
                      Sign out
                    </DropdownMenuItem>
                  </>
                ) : (
                  <>
                    <DropdownMenuItem asChild>
                      <Link href="/login">
                        <LogIn aria-hidden="true" />
                        Sign in
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/register">
                        <UserPlus aria-hidden="true" />
                        Create account
                      </Link>
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
            <span className="forge-nav-divider" />
            <MiniCart />
          </nav>
        </div>
        {!workshop && (
          <>
            <div className="forge-mobile-search forge-container">
              <SearchField
                value={q}
                onChange={setQ}
                onNavigate={() => setMobile(false)}
              />
            </div>
            <div className="forge-nav-bottom">
              <nav className="forge-container" aria-label="Shop navigation">
                <Link
                  href="/products"
                  prefetch={false}
                  className={cn(
                    "forge-nav-link",
                    pathname === "/products" && "is-active",
                  )}
                  aria-current={pathname === "/products" ? "page" : undefined}
                >
                  Shop all
                </Link>
                <NavigationMenus
                  routeKey={pathname}
                  onOpen={() => {
                    if (document.activeElement instanceof HTMLInputElement)
                      document.activeElement.blur();
                  }}
                />
                {links.slice(1).map(({ href, label, icon: Icon }) => (
                  <Link
                    href={href}
                    prefetch={false}
                    key={href}
                    className={cn(
                      "forge-nav-link",
                      pathname === href && "is-active",
                    )}
                    aria-current={pathname === href ? "page" : undefined}
                  >
                    {Icon && <Icon size={15} />} {label}
                    {label === "PC builder" && (
                      <span className="forge-small-tag">BETA</span>
                    )}
                  </Link>
                ))}
                <Link
                  className="forge-nav-compare"
                  href="/compare"
                  prefetch={false}
                >
                  <GitCompareArrows size={15} /> Compare
                </Link>
              </nav>
            </div>
          </>
        )}
      </header>
    </>
  );
}
