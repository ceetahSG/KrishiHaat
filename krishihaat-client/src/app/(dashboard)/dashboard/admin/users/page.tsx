import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminUsersClient } from "@/components/dashboard/AdminUsersClient";
import { PageLoadingState } from "@/components/shared/PageLoadingState";

export const metadata: Metadata = { title: "Users & operators" };

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<PageLoadingState label="Loading users" />}>
      <AdminUsersClient />
    </Suspense>
  );
}
