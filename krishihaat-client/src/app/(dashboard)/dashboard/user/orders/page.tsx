import { Suspense } from "react";
import type { Metadata } from "next";
import { UserOrdersClient } from "@/components/dashboard/UserOrdersClient";
import { PageLoadingState } from "@/components/shared/PageLoadingState";

export const metadata: Metadata = { title: "My orders" };

export default function UserOrdersPage() {
  return (
    <Suspense fallback={<PageLoadingState label="Loading your orders" />}>
      <UserOrdersClient />
    </Suspense>
  );
}
