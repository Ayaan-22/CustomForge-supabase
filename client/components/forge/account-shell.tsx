"use client";
import "@/app/workshop.css";
import "@/app/forge-bag.css";
import "@/app/forge-account.css";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  LayoutGrid,
  UserRound,
  Package,
  Heart,
  MapPin,
  CreditCard,
  ShieldCheck,
  LogOut,
  ChevronRight,
  CheckCircle2,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";

const routes = [
  { href: "/profile", label: "Overview", icon: LayoutGrid },
  { href: "/profile/edit", label: "My profile", icon: UserRound },
  { href: "/orders", label: "Orders", icon: Package },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
  { href: "/addresses", label: "Addresses", icon: MapPin },
  { href: "/payment-methods", label: "Payment methods", icon: CreditCard },
  { href: "/profile/security", label: "Security & 2FA", icon: ShieldCheck },
];
export function AccountLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link prefetch={false} href={href} className="link">
      {children}
      <ArrowRight className="ico" />
    </Link>
  );
}
export function SectionTitle({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="sectiontitle row split">
      <h2 className="display">{title}</h2>
      {children}
    </div>
  );
}
export function VerificationStatus() {
  const { isEmailVerified } = useAuth();
  return isEmailVerified ? (
    <span className="verified">
      <CheckCircle2 className="ico" />
      Email verified
    </span>
  ) : (
    <Link href="/verify-email" className="link warning" prefetch={false}>
      Verify email
    </Link>
  );
}
function Navigation({ active }: { active: (typeof routes)[number] }) {
  const [expanded, setExpanded] = useState(false);
  const { logout } = useAuth();
  return (
    <>
      <button
        type="button"
        className="mobilepick"
        aria-expanded={expanded}
        aria-controls="account-menu"
        onClick={() => setExpanded(!expanded)}
      >
        <active.icon className="ico" />
        {active.label}
        <ChevronRight className="ico" />
      </button>
      <nav
        id="account-menu"
        aria-label="My account"
        className={"accountnav" + (expanded ? " expanded" : "")}
      >
        {routes.map(({ href, icon: Icon, label }) => (
          <Link
            href={href}
            key={href}
            prefetch={false}
            aria-current={active.href === href ? "page" : undefined}
          >
            <Icon className="ico" />
            {label}
          </Link>
        ))}
        <div className="logout">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button type="button">
                <LogOut className="ico" />
                Log out
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent className="account-dialog">
              <AlertDialogHeader>
                <AlertDialogTitle>Log out?</AlertDialogTitle>
                <AlertDialogDescription>
                  You’ll need to log in again to open your account.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Stay signed in</AlertDialogCancel>
                <AlertDialogAction onClick={() => void logout()}>
                  Log out <LogOut size={18} />
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </nav>
    </>
  );
}
export function AccountShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const parts = user?.name?.trim().split(/\s+/) ?? [];
  const initials =
    parts
      .slice(0, 2)
      .map((n) => Array.from(n)[0])
      .join("")
      .toUpperCase() || "CF";
  const first = Array.from(parts[0] || "");
  const active =
    routes.find((r) => r.href === pathname) ??
    (pathname === "/profile/change-password" ? routes[6] : routes[0]);
  return (
    <div className="account-ui forge-bag">
      <div className="gutter">
        <nav className="crumb row" aria-label="Breadcrumb">
          <Link href="/" prefetch={false}>Home</Link>
          <ChevronRight className="ico" />
          <Link href="/profile" prefetch={false}>My account</Link>
          {active !== routes[0] && (
            <>
              <ChevronRight className="ico" />
              <strong>
                {pathname === "/profile/change-password"
                  ? "Change password"
                  : active.label}
              </strong>
            </>
          )}
        </nav>
        <section className="banner">
          <Image
            src="/workshop/keyboard.webp"
            width={1050}
            height={480}
            alt=""
            priority
            sizes="60vw"
          />
          <div className="kicker">My account</div>
          <h1 className="display">
            Welcome back
            {first.length
              ? ", " +
                (first.length > 11
                  ? first.slice(0, 10).join("") + "…"
                  : first.join(""))
              : ""}
            .<Swoop />
          </h1>
          <Sticker />
        </section>
        <div className="layout">
          <aside aria-label="Account overview">
            <div className="identity row">
              <div className="avatar" aria-hidden="true">
                <span className="display">{initials}</span>
              </div>
              <div>
                <strong>{user?.name || "Your account"}</strong>
                <VerificationStatus />
              </div>
            </div>
            <Navigation active={active} key={pathname} />
          </aside>
          <div className="account-content">
            <div className="room" key={pathname}>
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
function Swoop() {
  return (
    <svg className="swoop" viewBox="0 0 300 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M1 17Q137 -10 283 6L277 7L300 13L284 12L291 16Q133 6 13 24L19 20L0 23L9 19ZM18 12Q151 -9 269 4Q151 -5 18 15Z"
      />
    </svg>
  );
}

function Sticker() {
  return (
    <svg className="sticker" viewBox="0 0 162 148" aria-hidden="true">
      <g fill="#ff600c" stroke="#fff8ec" strokeLinejoin="round" strokeWidth="5">
        <path d="M15 44H34V25H51V8H68V25H94V8H111V25H128V44H147V63H156V110H137V128H114V141H92V120H70V141H48V128H25V110H6V63H15Z" />
      </g>
      <path
        fill="#0d0c0b"
        d="M22 51H41V32H55V16H62V33H100V16H107V32H121V51H140V70H149V102H130V83H120V110H107V119H87V110H75V119H55V110H42V83H32V102H13V70H22Z"
      />
      <path fill="#ff600c" d="M32 53H51V42H111V53H130V67H120V90H42V67H32Z" />
      <path
        fill="#0d0c0b"
        d="M42 55H58V62H71V78H51V71H42ZM120 55H104V62H91V78H111V71H120Z"
      />
      <path
        fill="#fff8ec"
        d="M55 63H63V71H55ZM99 63H107V71H99ZM63 95H99V104H91V112H84V104H77V112H70V104H63Z"
      />
    </svg>
  );
}
