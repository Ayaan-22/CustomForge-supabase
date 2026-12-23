"use client";

import type React from "react";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Skeleton } from "@/components/ui/skeleton";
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

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push(`/login?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [isAuthenticated, isLoading, router, pathname]);

  if (isLoading || !isAuthenticated || !user) {
    return (
      <div className="account-ui forge-bag" role="status">
        <span className="sr-only">Opening your account…</span>
        <div className="gutter space-y-4 py-8">
          <Skeleton className="h-6 w-40 rounded-none bg-black/10" />
          <Skeleton className="h-44 w-full rounded-none bg-black/10" />
          <Skeleton className="h-96 w-full rounded-none bg-black/5" />
        </div>
      </div>
    );
  }

  return <AccountShell key={user.id}>{children}</AccountShell>;
}
