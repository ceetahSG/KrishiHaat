import type * as React from "react";
import { DashboardRoleGate } from "@/components/dashboard/DashboardRoleGate";

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardRoleGate role="admin">{children}</DashboardRoleGate>;
}
