import type { Metadata } from "next";
import { Sprout } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { PlaceholderPanel } from "@/components/shared/PlaceholderPanel";

export const metadata: Metadata = { title: "Crops" };

export default function AdminCropsPage() {
  return (
    <>
      <PageHeader
        title="Manage crops"
        subtitle="Catalogue the crops operators can attach to harvest batches."
      />
      <PlaceholderPanel
        label="Crops"
        icon={<Sprout className="icon" aria-hidden="true" />}
        title="No crops listed yet."
        description="Add crops with a name, category, season and image so operators can publish harvests under them."
      />
    </>
  );
}
