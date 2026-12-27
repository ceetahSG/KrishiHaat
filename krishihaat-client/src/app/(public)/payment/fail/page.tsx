import type { Metadata } from "next";
import Link from "next/link";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { PageLoadingState } from "@/components/shared/PageLoadingState";

export const metadata: Metadata = { title: "Payment failed" };

export default async function PaymentFailPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string | string[] }>;
}) {
  const { reason } = await searchParams;
  const hasUnknownOrder = reason === "unknown_order";
  const heading = hasUnknownOrder
    ? "We couldn’t find this order."
    : "The payment gateway reported a failed checkout.";
  const message = hasUnknownOrder
    ? "Open My Orders to check whether the order was created. Don’t retry until you confirm its status."
    : "If your bank or wallet shows a charge, check My Orders before trying again.";

  return (
    <RoleGuard
      role="user"
      skeleton={<PageLoadingState label="Checking your payment…" />}
    >
      <section className="section">
        <div className="container">
          <div className="form-card mx-auto max-w-xl text-center">
            <p className="eyebrow justify-center">Payment result</p>
            <h1 className="t-display-sm mt-2">{heading}</h1>
            <p className="t-muted mt-3 text-sm leading-relaxed">{message}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Link className="btn btn--primary" href="/batches">
                Browse Harvests
              </Link>
              <Link className="btn btn--outline" href="/dashboard/user/orders">
                My Orders
              </Link>
            </div>
          </div>
        </div>
      </section>
    </RoleGuard>
  );
}
