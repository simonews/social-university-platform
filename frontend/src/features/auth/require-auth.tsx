"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "./use-auth";

/**
 * Redirects to /login once loading has finished and the user is not
 * authenticated. Returns the current auth flags so callers can render their own
 * loading state.
 */
export function useRequireAuth() {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  React.useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isAuthenticated, isLoading, router]);

  return { isAuthenticated, isLoading };
}

/**
 * Wrapper for pages that require authentication. While loading it shows the
 * fallback; if unauthenticated it renders nothing (a redirect is in flight);
 * otherwise it renders the children. Provided for future protected pages —
 * /profile intentionally shows a sign-in CTA instead of redirecting.
 */
export function RequireAuth({
  children,
  fallback,
}: {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const { isAuthenticated, isLoading } = useRequireAuth();

  if (isLoading) {
    return <>{fallback ?? <div className="py-16 text-center text-sm text-muted-foreground">Loading…</div>}</>;
  }
  if (!isAuthenticated) {
    return null;
  }
  return <>{children}</>;
}
