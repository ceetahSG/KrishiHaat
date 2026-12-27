import type * as React from "react";
import { DashboardRoleGate } from "@/components/dashboard/DashboardRoleGate";

export default function OperatorDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardRoleGate role="operator">{children}</DashboardRoleGate>;
}
