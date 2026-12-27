import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminTransactionsClient } from "@/components/dashboard/AdminTransactionsClient";
import { PageLoadingState } from "@/components/shared/PageLoadingState";

export const metadata: Metadata = { title: "Transactions" };

export default function AdminTransactionsPage() {
  return (
    <Suspense fallback={<PageLoadingState label="Loading transactions" />}>
      <AdminTransactionsClient />
    </Suspense>
  );
}
