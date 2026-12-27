import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BatchDetail } from "@/components/public/BatchDetail";
import { isApiError, publicFetch } from "@/lib/api-client";
import type { BatchDetailResponse } from "@/types";

type Props = PageProps<"/batches/[id]">;

async function loadBatch(id: string) {
  try {
    return await publicFetch<BatchDetailResponse>(`/api/batches/${encodeURIComponent(id)}`, {
      cache: "no-store",
    });
  } catch (error) {
    if (isApiError(error) && error.status === 404) return null;
    throw error;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const response = await loadBatch(id);
  if (!response) return { title: "Harvest not found" };
  const { batch } = response;
  return {
    title: `${batch.title} · ${batch.district}`,
    description: `${batch.cropName} from ${batch.farmName}, ${batch.district}. Harvest ${new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Dhaka" }).format(new Date(batch.harvestDate))}.`,
  };
}

function BatchLoading() {
  return (
    <section className="detail-page" aria-label="Loading harvest details">
      <div className="container detail-grid">
        <div>
          <div className="skeleton-block detail-skeleton__image" />
          <div className="skeleton-line skeleton-line--title mt-6" />
          <div className="skeleton-line skeleton-line--wide mt-3" />
        </div>
        <div className="skeleton-block detail-skeleton__panel" />
      </div>
    </section>
  );
}

export default async function BatchDetailPage({ params }: Props) {
  const { id } = await params;
  const response = await loadBatch(id);
  if (!response) notFound();

  return (
    <Suspense fallback={<BatchLoading />}>
      <BatchDetail batch={response.batch} />
    </Suspense>
  );
}
