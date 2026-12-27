import { Suspense } from "react";
import type { Metadata } from "next";
import { UserPaymentsClient } from "@/components/dashboard/UserPaymentsClient";
import { PageLoadingState } from "@/components/shared/PageLoadingState";

export const metadata: Metadata = { title: "Payment history" };

export default function UserPaymentsPage() {
  return (
    <Suspense fallback={<PageLoadingState label="Loading your payments" />}>
      <UserPaymentsClient />
    </Suspense>
  );
}
