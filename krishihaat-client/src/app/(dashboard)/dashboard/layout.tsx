import { Suspense, type ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  // Suspense keeps the shell's URL-dependent chrome (sidebar active links and
  // topbar title) prerenderable on dynamic child routes such as batch details.
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardShell>{children}</DashboardShell>
    </Suspense>
  );
}
