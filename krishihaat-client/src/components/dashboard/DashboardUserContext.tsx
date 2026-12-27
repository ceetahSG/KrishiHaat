"use client";

import * as React from "react";
import type { UserSafe } from "@/types";

export interface DashboardUserContextValue {
  user: UserSafe;
  refreshUser: () => Promise<void>;
}

const DashboardUserContext =
  React.createContext<DashboardUserContextValue | null>(null);

export function DashboardUserProvider({
  value,
  children,
}: {
  value: DashboardUserContextValue;
  children: React.ReactNode;
}) {
  return (
    <DashboardUserContext.Provider value={value}>
      {children}
    </DashboardUserContext.Provider>
  );
}

export function useDashboardUser(): DashboardUserContextValue {
  const context = React.useContext(DashboardUserContext);
  if (!context) {
    throw new Error("useDashboardUser must be used inside DashboardShell");
  }
  return context;
}
