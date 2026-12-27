"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Layers } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pagination } from "@/components/shared/Pagination";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { TableScroll } from "@/components/shared/TableScroll";
import { apiFetch, isApiError } from "@/lib/api-client";
import { BATCH_STATUSES, type BatchStatus } from "@/lib/constants";
import { formatDate, formatKg, formatTaka } from "@/lib/format";
import { getBatchDisplayBadge } from "@/lib/status";
import { cn } from "@/lib/utils";
import type { AdminBatchesResponse, BatchView } from "@/types";

const PAGE_LIMIT = 10;

const STATUS_LABELS: Record<BatchStatus, string> = {
  open: "Open",
  dispatched: "Dispatched",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export function AdminBatchesClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const statusParam = searchParams.get("status") ?? "";
  const activeStatus = BATCH_STATUSES.includes(statusParam as BatchStatus)
    ? (statusParam as BatchStatus)
    : "";
  const pageParam = Number(searchParams.get("page") ?? "1");
  const currentPage =
    Number.isInteger(pageParam) && pageParam >= 1 ? pageParam : 1;

  const [attempt, setAttempt] = React.useState(0);
  const requestKey = `${activeStatus}:${currentPage}:${attempt}`;
  const [state, setState] = React.useState<{
    key: string;
    batches: BatchView[];
    total: number;
    totalPages: number;
    error: string | null;
  }>({ key: "", batches: [], total: 0, totalPages: 1, error: null });

  React.useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({
      page: String(currentPage),
      limit: String(PAGE_LIMIT),
    });
    if (activeStatus) params.set("status", activeStatus);

    apiFetch<AdminBatchesResponse>(`/api/admin/batches?${params.toString()}`)
      .then((res) => {
        if (!cancelled) {
          setState({
            key: requestKey,
            batches: res.batches,
            total: res.total,
            totalPages: Math.max(1, res.totalPages),
            error: null,
          });
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setState({
            key: requestKey,
            batches: [],
            total: 0,
            totalPages: 1,
            error: isApiError(err) ? err.message : "Could not load batches.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeStatus, currentPage, requestKey]);

  const loading = state.key !== requestKey;
  const { batches, total, totalPages, error } = state;

  function buildHref(nextStatus: string, nextPage: number): string {
    const params = new URLSearchParams();
    if (nextStatus) params.set("status", nextStatus);
    if (nextPage > 1) params.set("page", String(nextPage));
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  }

  return (
    <>
      <PageHeader
        title="All harvest batches"
        subtitle="Monitor grower listings, stock sold and harvest dates across the platform."
      />

      <section className="dash-card" aria-label="All harvest batches">
        <div className="dash-card__head">
          <div className="toolbar" role="group" aria-label="Filter batches by status">
            <button
              type="button"
              className={cn("chip", activeStatus === "" && "is-active")}
              aria-pressed={activeStatus === ""}
              onClick={() => router.push(buildHref("", 1))}
            >
              All
            </button>
            {BATCH_STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                className={cn("chip", activeStatus === status && "is-active")}
                aria-pressed={activeStatus === status}
                onClick={() => router.push(buildHref(status, 1))}
              >
                {STATUS_LABELS[status]}
              </button>
            ))}
          </div>
        </div>

        <div className="dash-card__body">
          {loading ? (
            <div className="space-y-3 py-4" aria-busy="true" aria-label="Loading batches">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="skeleton-line skeleton-line--wide" />
              ))}
            </div>
          ) : error ? (
            <ErrorState
              description={error}
              onRetry={() => setAttempt((n) => n + 1)}
              homeHref="/dashboard/admin"
              homeLabel="Back to overview"
            />
          ) : batches.length === 0 ? (
            <EmptyState
              icon={<Layers className="icon" aria-hidden="true" />}
              title="No harvest batches found."
              description="Try clearing the status filter to see all platform batches."
              action={
                activeStatus ? (
                  <button
                    type="button"
                    className="btn btn--outline"
                    onClick={() => router.push(buildHref("", 1))}
                  >
                    Show all batches
                  </button>
                ) : undefined
              }
            />
          ) : (
            <>
              <TableScroll label="All harvest batches">
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Batch &amp; crop</th>
                      <th>Operator</th>
                      <th>Harvest date</th>
                      <th>Sold / total kg</th>
                      <th>Price</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batches.map((batch) => {
                      const badge = getBatchDisplayBadge(batch);
                      return (
                        <tr key={batch._id}>
                          <td>
                            <div className="flex items-center gap-3">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={batch.image}
                                alt=""
                                className="size-11 shrink-0 rounded-[10px] border border-harvest-chaff-soft object-cover"
                              />
                              <div className="min-w-0">
                                <Link
                                  href={`/batches/${batch._id}`}
                                  className="block truncate font-semibold text-harvest-forest hover:underline"
                                >
                                  {batch.title}
                                </Link>
                                <span className="text-xs text-harvest-ink-faint">
                                  {batch.cropName} ({batch.category}) · {batch.district}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="font-medium text-harvest-ink">
                              {batch.farmName}
                            </div>
                            <div className="text-xs text-harvest-ink-faint">
                              {batch.operatorName}
                              {batch.operatorEmail ? ` · ${batch.operatorEmail}` : ""}
                            </div>
                          </td>
                          <td>{formatDate(batch.harvestDate)}</td>
                          <td className="tabular-nums">
                            {formatKg(batch.soldKg)} / {formatKg(batch.totalKg)}
                          </td>
                          <td className="tabular-nums font-semibold">
                            {formatTaka(batch.pricePerKg)} / kg
                          </td>
                          <td>
                            <StatusBadge tone={badge.tone} label={badge.label} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </TableScroll>

              {totalPages > 1 ? (
                <div className="pt-4">
                  <Pagination
                    page={currentPage}
                    totalPages={totalPages}
                    getPageHref={(page) => buildHref(activeStatus, page)}
                    summary={`Showing ${batches.length} of ${total} batches`}
                  />
                </div>
              ) : null}
            </>
          )}
        </div>
      </section>
    </>
  );
}
