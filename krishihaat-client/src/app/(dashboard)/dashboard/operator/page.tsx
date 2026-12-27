import type { Metadata } from "next";
import Link from "next/link";
import { Layers } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";

export const metadata: Metadata = { title: "Operator overview" };

export default function OperatorOverviewPage() {
  return (
    <>
      <PageHeader
        title="Operator overview"
        subtitle="Your batches, stock and sales at a glance."
        actions={
          <Link
            className="btn btn--primary"
            href="/dashboard/operator/add-batch"
          >
            Add batch
          </Link>
        }
      />
      <section className="dash-card" aria-label="Operator overview">
        <div className="dash-card__body pt-4">
          <EmptyState
            icon={<Layers className="icon" aria-hidden="true" />}
            title="No open batches yet."
            description="Create a harvest batch to start taking pre-orders from buyers."
            action={
              <Link
                className="btn btn--outline"
                href="/dashboard/operator/my-batches"
              >
                My batches
              </Link>
            }
          />
        </div>
      </section>
    </>
  );
}
