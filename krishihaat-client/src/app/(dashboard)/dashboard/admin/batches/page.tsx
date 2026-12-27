import type { Metadata } from "next";
import { Layers } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { PlaceholderPanel } from "@/components/shared/PlaceholderPanel";

export const metadata: Metadata = { title: "Batches" };

export default function AdminBatchesPage() {
  return (
    <>
      <PageHeader
        title="All batches"
        subtitle="Read-only view of every harvest batch across operators."
      />
      <PlaceholderPanel
        label="Batches"
        icon={<Layers className="icon" aria-hidden="true" />}
        title="No batches found."
        description="All harvest batches will appear here with operator, crop, harvest date, stock and status filters."
      />
    </>
  );
}
