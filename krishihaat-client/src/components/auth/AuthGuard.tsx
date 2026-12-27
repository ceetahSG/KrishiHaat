"use client";

import * as React from "react";
import { useSession } from "@/lib/auth-client";
import { useLoginRedirect } from "@/components/auth/use-login-redirect";

export interface AuthGuardProps {
  children: React.ReactNode;
  skeleton?: React.ReactNode;
}

/**
 * Gates private UI on the Better Auth session. While `useSession` is pending
 * (including after a hard reload) it renders the skeleton, never redirecting
 * a signed-in user to login. Once resolved with no session, it replaces the
 * route with `/login?redirect=<pathname+search>`.
 */
export function AuthGuard({ children, skeleton = null }: AuthGuardProps) {
  const { data: session, isPending, isRefetching } = useSession();
  const redirectToLogin = useLoginRedirect();
  const user = session?.user ?? null;
  const loading = isPending || (isRefetching && !user);

  React.useEffect(() => {
    if (loading || user) {
      return;
    }
    redirectToLogin();
  }, [loading, user, redirectToLogin]);

  if (loading || !user) {
    return <>{skeleton}</>;
  }

  return <>{children}</>;
}
