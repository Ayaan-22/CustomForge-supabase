import type { Metadata } from "next";
import type { ReactNode } from "react";
import { RequireSession } from "@/components/require-session";
import { AccountShell } from "@/components/forge/account-shell";

export const metadata: Metadata = {
  title: "Payment Methods",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <RequireSession>
      <AccountShell>{children}</AccountShell>
    </RequireSession>
  );
}
