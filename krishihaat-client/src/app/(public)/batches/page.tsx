import { Suspense } from "react";
import type { Metadata } from "next";
import { BatchCatalogue } from "@/components/public/BatchCatalogue";
import { BatchGridSkeleton } from "@/components/public/BatchCard";

export const metadata: Metadata = {
  title: "Harvest Batches",
  description: "Browse open harvest pre-orders by crop, district and harvest date.",
};

export default function BatchesPage() {
  return (
    <Suspense fallback={<section className="section"><div className="container"><BatchGridSkeleton /></div></section>}>
      <BatchCatalogue />
    </Suspense>
  );
}
