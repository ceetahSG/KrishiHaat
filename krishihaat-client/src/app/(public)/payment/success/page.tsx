import type { Metadata } from "next";
import Link from "next/link";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { PageLoadingState } from "@/components/shared/PageLoadingState";

export const metadata: Metadata = { title: "Payment successful" };

export default function PaymentSuccessPage() {
  return (
    <RoleGuard
      role="user"
      skeleton={<PageLoadingState label="Checking your payment…" />}
    >
      <section className="section">
        <div className="container">
          <div className="form-card mx-auto max-w-xl text-center">
            <p className="eyebrow justify-center">Payment result</p>
            <h1 className="t-display-sm mt-2">Your harvest is reserved.</h1>
            <p className="t-muted mt-3 text-sm leading-relaxed">
              Payment confirmation, your order summary and payment badges connect
              on this page. Sold-out orders show a refund-pending notice here.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Link className="btn btn--primary" href="/dashboard/user">
                My dashboard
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
