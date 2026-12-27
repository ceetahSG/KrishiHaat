import type { Metadata } from "next";
import Link from "next/link";
import { Package } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { PlaceholderPanel } from "@/components/shared/PlaceholderPanel";

export const metadata: Metadata = { title: "Harvest Batches" };

export default function BatchesPage() {
  return (
    <section className="section">
      <div className="container">
        <PageHeader
          title="Harvest Batches"
          subtitle="Browse this season's open harvests by category, district and harvest date."
          actions={
            <Link className="btn btn--outline" href="/">
              Back to Home
            </Link>
          }
        />
        <div className="mt-6">
          <PlaceholderPanel
            label="Harvest Batches"
            icon={<Package className="icon" aria-hidden="true" />}
            title="The batch catalogue is being prepared."
            description="Search, crop category and district filters, sorting and pagination for open harvest batches will land here next."
          />
        </div>
      </div>
    </section>
  );
}
