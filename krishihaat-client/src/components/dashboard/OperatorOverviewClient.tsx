"use client";

import * as React from "react";
import Link from "next/link";
import {
  Layers,
  PackageCheck,
  Scale,
  Wallet,
} from "lucide-react";
import { useDashboardUser } from "@/components/dashboard/DashboardUserContext";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { TableScroll } from "@/components/shared/TableScroll";
import { apiFetch, isApiError } from "@/lib/api-client";
import {
  formatDate,
  formatKg,
  formatMoneyValue,
  formatNumber,
  formatTaka,
} from "@/lib/format";
import { getBatchDisplayBadge } from "@/lib/status";
import type {
  BatchView,
  OperatorBatchesResponse,
  OperatorStatsResponse,
} from "@/types";

export function OperatorOverviewClient() {
  const { user } = useDashboardUser();
  const [attempt, setAttempt] = React.useState(0);
  const [state, setState] = React.useState<{
    status: "loading" | "error" | "ready";
    stats: OperatorStatsResponse | null;
    recentBatches: BatchView[];
    error: string | null;
  }>({ status: "loading", stats: null, recentBatches: [], error: null });

  React.useEffect(() => {
    let cancelled = false;

    Promise.all([
      apiFetch<OperatorStatsResponse>("/api/operator/stats"),
      apiFetch<OperatorBatchesResponse>("/api/operator/batches?limit=5"),
    ])
      .then(([statsRes, batchesRes]) => {
        if (cancelled) return;
        setState({
          status: "ready",
          stats: statsRes,
          recentBatches: batchesRes.batches,
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setState({
          status: "error",
          stats: null,
          recentBatches: [],
          error: isApiError(err)
            ? err.message
            : "Could not load your operator overview.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const loading = state.status === "loading";
  const { stats, recentBatches, error } = state;

  const addBatchAction = user.isVerified ? (
    <Link className="btn btn--primary" href="/dashboard/operator/add-batch">
      Add batch
    </Link>
  ) : (
    <button
      type="button"
      className="btn btn--primary"
      disabled
      title="Your account must be verified by an admin before adding batches"
    >
      Add batch
    </button>
  );

  if (loading) {
    return (
      <>
        <PageHeader
          title="Operator overview"
          subtitle="Your batches, stock and sales at a glance."
          actions={addBatchAction}
        />
        <div className="stat-grid" aria-busy="true" aria-label="Loading stats">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="stat-card">
              <div className="skeleton-line skeleton-line--short" />
              <div className="skeleton-line skeleton-line--title mt-3" />
            </div>
          ))}
        </div>
      </>
    );
  }

  if (error || !stats) {
    return (
      <>
        <PageHeader
          title="Operator overview"
          subtitle="Your batches, stock and sales at a glance."
        />
        <ErrorState
          description={error ?? "Could not load your operator overview."}
          onRetry={() => {
            setState({ status: "loading", stats: null, recentBatches: [], error: null });
            setAttempt((n) => n + 1);
          }}
          homeHref="/"
          homeLabel="Back to Home"
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Operator overview"
        subtitle="Your batches, stock and sales at a glance."
        actions={addBatchAction}
      />

      <div className="stat-grid">
        <StatCard
          label="Total Batches"
          value={formatNumber(stats.totalBatches)}
          icon={<Layers className="icon" />}
          tone="forest"
          meta="All harvests listed"
        />
        <StatCard
          label="Open Batches"
          value={formatNumber(stats.openBatches)}
          icon={<PackageCheck className="icon" />}
          tone="info"
          meta="Accepting pre-orders"
        />
        <StatCard
          label="Total Kg Sold"
          value={formatKg(stats.totalKgSold)}
          icon={<Scale className="icon" />}
          tone="mango"
          meta="Paid pre-orders"
        />
        <StatCard
          label="Total Revenue"
          value={
            <>
              <span className="currency">৳</span>
              {formatMoneyValue(stats.totalRevenue)}
            </>
          }
          icon={<Wallet className="icon" />}
          tone="clay"
          meta="Validated SSLCommerz payments"
        />
      </div>

      <section className="dash-card" aria-label="Recent batches">
        <div className="dash-card__head">
          <div>
            <h2 className="dash-card__title">Recent harvest batches</h2>
            <p className="dash-card__sub">
              Stock, harvest dates and pre-order status for your listings.
            </p>
          </div>
          {recentBatches.length > 0 ? (
            <Link
              className="btn btn--outline btn--sm"
              href="/dashboard/operator/my-batches"
            >
              Manage all batches
            </Link>
          ) : null}
        </div>

        <div className="dash-card__body">
          {recentBatches.length === 0 ? (
            <EmptyState
              icon={<Layers className="icon" aria-hidden="true" />}
              title="No batches yet."
              description={
                user.isVerified
                  ? "Create a harvest batch to start taking pre-orders from buyers."
                  : "Once an admin verifies your operator account, you can list your first harvest batch."
              }
              action={
                user.isVerified ? (
                  <Link
                    className="btn btn--outline"
                    href="/dashboard/operator/add-batch"
                  >
                    Add batch
                  </Link>
                ) : (
                  <Link className="btn btn--outline" href="/dashboard/profile">
                    Review profile
                  </Link>
                )
              }
            />
          ) : (
            <TableScroll label="Recent harvest batches">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Batch</th>
                    <th>Harvest date</th>
                    <th>Sold / total</th>
                    <th>Price</th>
                    <th>Status</th>
                    <th>Orders</th>
                  </tr>
                </thead>
                <tbody>
                  {recentBatches.map((batch) => {
                    const badge = getBatchDisplayBadge(batch);
                    return (
                      <tr key={batch._id}>
                        <td>
                          <Link
                            href={`/dashboard/operator/my-batches/${batch._id}`}
                            className="font-semibold text-harvest-forest hover:underline"
                          >
                            {batch.title}
                          </Link>
                        </td>
                        <td>{formatDate(batch.harvestDate)}</td>
                        <td className="tabular-nums">
                          {formatKg(batch.soldKg)} / {formatKg(batch.totalKg)}
                        </td>
                        <td className="tabular-nums">
                          {formatTaka(batch.pricePerKg)} / kg
                        </td>
                        <td>
                          <StatusBadge tone={badge.tone} label={badge.label} />
                        </td>
                        <td>
                          <Link
                            href={`/dashboard/operator/my-batches/${batch._id}`}
                            className="text-link"
                          >
                            View orders
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </TableScroll>
          )}
        </div>
      </section>
    </>
  );
}
