import type { Metadata } from "next";
import Link from "next/link";
import { Layers } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { PlaceholderPanel } from "@/components/shared/PlaceholderPanel";

export const metadata: Metadata = { title: "My batches" };

export default function MyBatchesPage() {
  return (
    <>
      <PageHeader
        title="My batches"
        subtitle="Manage stock, status and incoming pre-orders for each harvest."
        actions={
          <Link
            className="btn btn--primary"
            href="/dashboard/operator/add-batch"
          >
            Add batch
          </Link>
        }
      />
      <PlaceholderPanel
        label="My batches"
        icon={<Layers className="icon" aria-hidden="true" />}
        title="No batches yet."
        description="Once you list a harvest batch, its sold kilograms, price and status will appear here."
        action={
          <Link
            className="btn btn--outline"
            href="/dashboard/operator/add-batch"
          >
            Add batch
          </Link>
        }
      />
    </>
  );
}
