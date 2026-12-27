import type * as React from "react";
import { DashboardRoleGate } from "@/components/dashboard/DashboardRoleGate";

export default function BuyerDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardRoleGate role="user">{children}</DashboardRoleGate>;
}
