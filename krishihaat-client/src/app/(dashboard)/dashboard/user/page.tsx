import type { Metadata } from "next";
import Link from "next/link";
import { Package } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";

export const metadata: Metadata = { title: "Buyer overview" };

export default function BuyerOverviewPage() {
  return (
    <>
      <PageHeader
        title="Buyer overview"
        subtitle="Your harvest ledger at a glance."
        actions={
          <Link className="btn btn--primary" href="/batches">
            Browse harvests
          </Link>
        }
      />
      <section className="dash-card" aria-label="Buyer overview">
        <div className="dash-card__body pt-4">
          <EmptyState
            icon={<Package className="icon" aria-hidden="true" />}
            title="No orders yet."
            description="Pre-order a harvest batch to see your active reservations, totals and payment progress here."
            action={
              <Link className="btn btn--outline" href="/batches">
                Browse harvests
              </Link>
            }
          />
        </div>
      </section>
    </>
  );
}
