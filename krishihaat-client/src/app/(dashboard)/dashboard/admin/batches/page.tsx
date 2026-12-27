import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminBatchesClient } from "@/components/dashboard/AdminBatchesClient";
import { PageLoadingState } from "@/components/shared/PageLoadingState";

export const metadata: Metadata = { title: "All batches" };

export default function AdminBatchesPage() {
  return (
    <Suspense fallback={<PageLoadingState label="Loading batches" />}>
      <AdminBatchesClient />
    </Suspense>
  );
}
