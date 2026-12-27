import type { Metadata } from "next";
import Link from "next/link";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { PageLoadingState } from "@/components/shared/PageLoadingState";

export const metadata: Metadata = { title: "Payment cancelled" };

export default function PaymentCancelPage() {
  return (
    <RoleGuard
      role="user"
      skeleton={<PageLoadingState label="Checking your payment…" />}
    >
      <section className="section">
        <div className="container">
          <div className="form-card mx-auto max-w-xl text-center">
            <p className="eyebrow justify-center">Payment result</p>
            <h1 className="t-display-sm mt-2">
              Checkout cancelled.
            </h1>
            <p className="t-muted mt-3 text-sm leading-relaxed">
              The gateway reported that checkout was cancelled. If your bank or
              wallet shows a charge, check My Orders before trying again.
            </p>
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
