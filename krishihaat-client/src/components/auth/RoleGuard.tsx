"use client";

import * as React from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { FreshUserGate } from "@/components/auth/FreshUserGate";
import { ForbiddenState } from "@/components/shared/ForbiddenState";
import {
  ROLE_CONTEXT_LABELS,
  ROLE_DASHBOARD_PATHS,
  type Role,
} from "@/lib/constants";

export interface RoleGuardProps {
  role: Role;
  children: React.ReactNode;
  skeleton?: React.ReactNode;
}

/**
 * Checks the fresh `/api/users/me` role for a single route when used outside
 * the dashboard shell (e.g. buyer payment result pages). Shows the shared 403
 * card for a wrong role instead of leaking page contents.
 */
export function RoleGuard({ role, children, skeleton = null }: RoleGuardProps) {
  return (
    <AuthGuard skeleton={skeleton}>
      <FreshUserGate skeleton={skeleton}>
        {(user) => {
          if (user.role !== role) {
            return (
              <div className="container section">
                <ForbiddenState
                  dashboardHref={ROLE_DASHBOARD_PATHS[user.role]}
                  description={`This page is only available to ${ROLE_CONTEXT_LABELS[role]} accounts. You're signed in as ${ROLE_CONTEXT_LABELS[user.role]}.`}
                />
              </div>
            );
          }
          return <>{children}</>;
        }}
      </FreshUserGate>
    </AuthGuard>
  );
}
