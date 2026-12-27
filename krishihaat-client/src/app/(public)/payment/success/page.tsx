import * as React from "react";
import type { Metadata } from "next";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { PaymentResult } from "@/components/public/PaymentResult";
import { PageLoadingState } from "@/components/shared/PageLoadingState";

export const metadata: Metadata = { title: "Payment result" };

async function PaymentSuccessContent({
  searchParams,
}: {
  searchParams: Promise<{
    orderId?: string | string[];
    result?: string | string[];
  }>;
}) {
  const { orderId, result } = await searchParams;
  const normalizedOrderId = Array.isArray(orderId) ? orderId[0] : orderId;
  const resultHint = Array.isArray(result) ? result[0] : result;
  return (
    <PaymentResult
      key={normalizedOrderId ?? "missing-order"}
      orderId={normalizedOrderId}
      resultHint={resultHint}
    />
  );
}

export default function PaymentSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{
    orderId?: string | string[];
    result?: string | string[];
  }>;
}) {
  return (
    <RoleGuard
      role="user"
      skeleton={<PageLoadingState label="Checking your payment…" />}
    >
      <React.Suspense fallback={<PageLoadingState label="Checking your payment…" />}>
        <PaymentSuccessContent searchParams={searchParams} />
      </React.Suspense>
    </RoleGuard>
  );
}
