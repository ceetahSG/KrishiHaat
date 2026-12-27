"use client";

import type * as React from "react";
import { useDashboardUser } from "@/components/dashboard/DashboardUserContext";
import { ForbiddenState } from "@/components/shared/ForbiddenState";
import {
  ROLE_CONTEXT_LABELS,
  ROLE_DASHBOARD_PATHS,
  type Role,
} from "@/lib/constants";

export interface DashboardRoleGateProps {
  role: Role;
  children: React.ReactNode;
}

/**
 * Role check used inside `DashboardShell` for `/dashboard/user|operator|admin`
 * sections. Reads the fresh `UserSafe` loaded by `FreshUserGate` (via context)
 * so it never issues a second `/api/users/me` request. Wrong roles see the
 * shared 403 card inside the shell with a link to their own dashboard.
 */
export function DashboardRoleGate({
  role,
  children,
}: DashboardRoleGateProps) {
  const { user } = useDashboardUser();

  if (user.role !== role) {
    return (
      <ForbiddenState
        dashboardHref={ROLE_DASHBOARD_PATHS[user.role]}
        description={`This area is only available to ${ROLE_CONTEXT_LABELS[role]} accounts. You're signed in as ${ROLE_CONTEXT_LABELS[user.role]}.`}
      />
    );
  }

  return <>{children}</>;
}
