import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { PlaceholderPanel } from "@/components/shared/PlaceholderPanel";

export const metadata: Metadata = { title: "Add batch" };

export default function AddBatchPage() {
  return (
    <>
      <PageHeader
        title="Add batch"
        subtitle="List a new harvest for buyers to reserve before picking day."
      />
      <PlaceholderPanel
        label="Add batch"
        icon={<Plus className="icon" aria-hidden="true" />}
        title="Batch creation opens here."
        description="Verified operators will choose a crop and add the harvest date, stock, price per kg, minimum order and delivery charge on this page."
        action={
          <Link
            className="btn btn--outline"
            href="/dashboard/operator/my-batches"
          >
            My batches
          </Link>
        }
      />
    </>
  );
}
