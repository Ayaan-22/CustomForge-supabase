"use client";

import type React from "react";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { PagePending } from "@/components/forge/pending";
import { useLoginTarget } from "@/components/require-session";
import { useAuth } from "@/lib/auth-context";
import { AccountShell } from "@/components/forge/account-shell";

export default function ProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, isLoading, user } = useAuth();

  const login = useLoginTarget(pathname, isAuthenticated);
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push(login);
    }
  }, [isAuthenticated, isLoading, router, login]);

  if (isLoading || !isAuthenticated || !user) {
    return <PagePending view="account" message="Opening your account…" />;
  }

  return <AccountShell key={user.id}>{children}</AccountShell>;
}
