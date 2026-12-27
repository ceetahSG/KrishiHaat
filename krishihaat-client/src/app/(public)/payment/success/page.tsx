import type { Metadata } from "next";
import Link from "next/link";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { PageLoadingState } from "@/components/shared/PageLoadingState";

export const metadata: Metadata = { title: "Payment result" };

const PAYMENT_RESULT_COPY = {
  confirmed: {
    eyebrow: "Payment confirmed",
    heading: "Your harvest is reserved.",
    message: "Your payment was confirmed and the batch stock is reserved. You can review your order in your dashboard.",
  },
  processing: {
    eyebrow: "Payment processing",
    heading: "We’re checking your payment.",
    message: "Your payment confirmation is still processing. Your order is not confirmed yet; check My Orders again shortly.",
  },
  refund_pending: {
    eyebrow: "Refund pending",
    heading: "The harvest sold out.",
    message: "Your payment was validated, but the batch sold out before we could reserve your kilograms. The order was cancelled and your refund is pending.",
  },
  unknown: {
    eyebrow: "Payment status",
    heading: "We couldn’t confirm the result.",
    message: "Check My Orders before trying again, so you don’t place a duplicate order.",
  },
} as const;

export default async function PaymentSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ result?: string | string[] }>;
}) {
  const { result } = await searchParams;
  const copy =
    result === "confirmed"
      ? PAYMENT_RESULT_COPY.confirmed
      : result === "processing"
        ? PAYMENT_RESULT_COPY.processing
        : result === "refund_pending"
          ? PAYMENT_RESULT_COPY.refund_pending
          : PAYMENT_RESULT_COPY.unknown;

  return (
    <RoleGuard
      role="user"
      skeleton={<PageLoadingState label="Checking your payment…" />}
    >
      <section className="section">
        <div className="container">
          <div className="form-card mx-auto max-w-xl text-center">
            <p className="eyebrow justify-center">{copy.eyebrow}</p>
            <h1 className="t-display-sm mt-2">{copy.heading}</h1>
            <p className="t-muted mt-3 text-sm leading-relaxed" role="status">
              {copy.message}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Link className="btn btn--primary" href="/dashboard/user/orders">
                My Orders
              </Link>
              <Link className="btn btn--outline" href="/batches">
                Browse Harvests
              </Link>
            </div>
          </div>
        </div>
      </section>
    </RoleGuard>
  );
}
