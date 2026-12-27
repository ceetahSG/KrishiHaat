"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { ROLE_DASHBOARD_PATHS } from "@/lib/constants";
import { useDashboardUser } from "./DashboardUserContext";

/**
 * `/dashboard` entry: replaces the URL with the signed-in role's own dashboard
 * (Buyer `/dashboard/user`, Operator `/dashboard/operator`, Admin
 * `/dashboard/admin`) using the fresh account record.
 */
export function DashboardEntryRedirect() {
  const { user } = useDashboardUser();
  const router = useRouter();
  const target = ROLE_DASHBOARD_PATHS[user.role];

  React.useEffect(() => {
    router.replace(target);
  }, [router, target]);

  return (
    <div
      className="grid gap-3"
      role="status"
      aria-busy="true"
      aria-label="Opening your dashboard"
    >
      <Skeleton className="h-8 w-56 max-w-full" />
      <Skeleton className="h-4 w-72 max-w-full" />
      <div className="stat-grid">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-[5.5rem] rounded-[0.9rem]" />
        ))}
      </div>
      <Skeleton className="h-56 rounded-2xl" />
      <span className="sr-only">Opening your dashboard…</span>
    </div>
  );
}
