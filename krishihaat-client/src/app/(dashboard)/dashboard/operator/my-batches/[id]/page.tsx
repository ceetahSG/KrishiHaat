import type { Metadata } from "next";
import Link from "next/link";
import { Layers } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { PlaceholderPanel } from "@/components/shared/PlaceholderPanel";

export const metadata: Metadata = { title: "Batch details" };

export default function OperatorBatchDetailPage() {
  return (
    <>
      <PageHeader
        title="Batch details"
        subtitle="Review stock, edit listing details and manage incoming pre-orders."
        actions={
          <Link
            className="btn btn--outline"
            href="/dashboard/operator/my-batches"
          >
            My batches
          </Link>
        }
      />
      <PlaceholderPanel
        label="Batch details"
        icon={<Layers className="icon" aria-hidden="true" />}
        title="Batch management is being prepared."
        description="Batch status controls, incoming pre-orders and buyer details will appear here for your harvest."
        action={
          <Link
            className="btn btn--outline"
            href="/dashboard/operator/my-batches"
          >
            Back to my batches
          </Link>
        }
      />
    </>
  );
}
