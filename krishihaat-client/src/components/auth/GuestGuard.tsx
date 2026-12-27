"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { PageLoadingState } from "@/components/dashboard/DashboardSkeleton";
import { useSession } from "@/lib/auth-client";
import { isRole } from "@/lib/constants";
import { resolvePostAuthPath } from "@/lib/format";

export interface GuestGuardProps {
  children: React.ReactNode;
  /** Rendered while the session resolves and while a signed-in visitor redirects. */
  fallback?: React.ReactNode;
}

/**
 * Wraps guest-only routes such as `/login` and `/register`.
 *
 * A signed-in visitor is redirected immediately to a safe `redirect` query
 * target (if present and internal) or to their own role dashboard. The pending
 * session state renders a skeleton instead of flashing the form.
 */
export function GuestGuard({ children, fallback }: GuestGuardProps) {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const user = session?.user ?? null;
  const role = isRole(user?.role) ? user.role : "user";

  React.useEffect(() => {
    if (isPending || !user) {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const target = resolvePostAuthPath(params.get("redirect"), role);
    router.replace(target);
  }, [isPending, user, role, router]);

  if (isPending || user) {
    return (
      <>
        {fallback ?? <PageLoadingState label="Checking your session…" />}
      </>
    );
  }

  return <>{children}</>;
}
