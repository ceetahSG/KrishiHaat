import { Suspense } from "react";
import type { Metadata } from "next";
import { OperatorMyBatchesClient } from "@/components/dashboard/OperatorMyBatchesClient";
import { PageLoadingState } from "@/components/shared/PageLoadingState";

export const metadata: Metadata = { title: "My batches" };

export default function MyBatchesPage() {
  return (
    <Suspense fallback={<PageLoadingState label="Loading your batches" />}>
      <OperatorMyBatchesClient />
    </Suspense>
  );
}
