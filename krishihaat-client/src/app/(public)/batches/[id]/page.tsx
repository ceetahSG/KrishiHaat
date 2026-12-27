import type { Metadata } from "next";
import Link from "next/link";
import { Package } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { PlaceholderPanel } from "@/components/shared/PlaceholderPanel";

export const metadata: Metadata = { title: "Harvest batch" };

export default function BatchDetailPage() {
  return (
    <section className="section">
      <div className="container">
        <PageHeader
          title="Harvest batch"
          subtitle="Review the crop, grower, harvest date and available kilograms before reserving."
          actions={
            <Link className="btn btn--outline" href="/batches">
              All harvests
            </Link>
          }
        />
        <div className="mt-6">
          <PlaceholderPanel
            label="Harvest batch"
            icon={<Package className="icon" aria-hidden="true" />}
            title="Batch details are being prepared."
            description="The batch gallery, grower rule, harvest facts and pre-order form connect here from the live batch endpoint."
            action={
              <Link className="btn btn--outline" href="/batches">
                Browse harvests
              </Link>
            }
          />
        </div>
      </div>
    </section>
  );
}
