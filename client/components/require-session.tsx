"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { protectedReturn, verificationUrl } from "@/lib/safe-redirect";
import { useAuth } from "@/lib/auth-context";
import { PagePending } from "./forge/pending";

// Only a session lost on a protected screen gets the extra recovery step.
// A direct guest visit keeps its existing sign-in redirect.
export function useLoginTarget(pathname: string, authenticated: boolean) {
  const signedIn = useRef(authenticated);
  useEffect(() => {
    if (authenticated) signedIn.current = true;
  }, [authenticated]);
  const expired = !authenticated && signedIn.current;
  return (
    "/login?redirect=" +
    encodeURIComponent(protectedReturn(pathname, typeof window === "undefined" ? "" : window.location.search)) +
    (expired ? "&expired=1" : "")
  );
}
export function RequireSession({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading, isEmailVerified } = useAuth();
  const router = useRouter(),
    pathname = usePathname();
  const login = useLoginTarget(pathname, isAuthenticated);
  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated) router.replace(login);
      else if (!isEmailVerified)
        router.replace(verificationUrl(pathname, window.location.search));
    }
  }, [isAuthenticated, isLoading, isEmailVerified, login, pathname, router]);
  if (isLoading || !isAuthenticated || !isEmailVerified)
    return (
      <PagePending
        view="access"
        message={
          isLoading
            ? "Checking your session…"
            : !isAuthenticated
              ? "Opening sign in…"
              : "Opening email verification…"
        }
      />
    );
  return children;
}
