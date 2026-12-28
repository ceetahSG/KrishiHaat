"use client";

import * as React from "react";
import Link from "next/link";
import {
  Clock,
  Layers,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { apiFetch, isApiError } from "@/lib/api-client";
import {
  formatMoneyValue,
  formatNumber,
  formatTaka,
} from "@/lib/format";
import type { AdminStatsResponse } from "@/types";

export function AdminOverviewClient() {
  const [attempt, setAttempt] = React.useState(0);
  const [state, setState] = React.useState<{
    status: "loading" | "error" | "ready";
    stats: AdminStatsResponse | null;
    error: string | null;
  }>({ status: "loading", stats: null, error: null });

  React.useEffect(() => {
    let cancelled = false;

    apiFetch<AdminStatsResponse>("/api/admin/stats")
      .then((res) => {
        if (!cancelled) {
          setState({ status: "ready", stats: res, error: null });
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setState({
            status: "error",
            stats: null,
            error: isApiError(err)
              ? err.message
              : "Could not load admin overview.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const loading = state.status === "loading";
  const { stats, error } = state;

  if (loading) {
    return (
      <>
        <PageHeader
          title="Admin overview"
          subtitle="Platform-wide users, harvests and validated revenue."
        />
        <div className="stat-grid" aria-busy="true" aria-label="Loading admin stats">
          {Array.from({ length: 5 }).map((_, index) => (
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
          title="Admin overview"
          subtitle="Platform-wide users, harvests and validated revenue."
        />
        <ErrorState
          description={error ?? "Could not load admin overview."}
          onRetry={() => {
            setState({ status: "loading", stats: null, error: null });
            setAttempt((n) => n + 1);
          }}
          homeHref="/"
          homeLabel="Back to Home"
        />
      </>
    );
  }

  const hasChartRevenue = stats.revenueByCategory.some((c) => c.revenue > 0);

  return (
    <>
      <PageHeader
        title="Admin overview"
        subtitle="Platform-wide users, harvests and validated revenue."
        actions={
          <Link className="btn btn--outline" href="/dashboard/admin/users?role=operator">
            Review operators
          </Link>
        }
      />

      <div className="stat-grid">
        <StatCard
          label="Total Users"
          value={formatNumber(stats.totalUsers)}
          icon={<Users className="icon" />}
          tone="forest"
          meta="All registered accounts"
        />
        <StatCard
          label="Total Operators"
          value={formatNumber(stats.totalOperators)}
          icon={<ShieldCheck className="icon" />}
          tone="info"
          meta="Growers & farm operators"
        />
        <StatCard
          label="Pending Verifications"
          value={formatNumber(stats.pendingOperators)}
          icon={<Clock className="icon" />}
          tone="mango"
          meta={
            <Link href="/dashboard/admin/users?role=operator" className="text-link">
              Verify operators
            </Link>
          }
        />
        <StatCard
          label="Total Batches"
          value={formatNumber(stats.totalBatches)}
          icon={<Layers className="icon" />}
          tone="forest"
          meta="Across all statuses"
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

      <section className="dash-card" aria-label="Revenue by crop category">
        <div className="dash-card__head">
          <div>
            <h2 className="dash-card__title">Revenue by crop category</h2>
            <p className="dash-card__sub">
              Aggregated from validated payments joined to harvest batches.
            </p>
          </div>
          <Link className="btn btn--outline btn--sm" href="/dashboard/admin/transactions">
            View transactions
          </Link>
        </div>

        <div className="dash-card__body pt-4">
          {!hasChartRevenue ? (
            <EmptyState
              icon={<Wallet className="icon" aria-hidden="true" />}
              title="No validated revenue yet."
              description="Once buyers complete SSLCommerz payments, category revenue will appear here."
            />
          ) : (
            <>
              <div className="h-72 w-full" aria-hidden="true">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={stats.revenueByCategory}
                    margin={{ top: 10, right: 16, left: 8, bottom: 12 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="var(--chart-grid)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="category"
                      tick={{ fill: "var(--chart-tick)", fontSize: 12 }}
                      axisLine={{ stroke: "var(--chart-axis)" }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: "var(--chart-tick)", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(value: number) => `৳${formatNumber(value)}`}
                    />
                    <Tooltip
                      cursor={{ fill: "var(--chart-cursor)" }}
                      contentStyle={{
                        backgroundColor: "var(--tooltip-bg)",
                        borderColor: "var(--tooltip-border)",
                        borderRadius: "10px",
                        color: "var(--tooltip-text)",
                      }}
                      labelStyle={{ color: "var(--tooltip-text)" }}
                      itemStyle={{ color: "var(--tooltip-text)" }}
                      formatter={(value) => [
                        formatTaka(typeof value === "number" ? value : Number(value ?? 0)),
                        "Revenue",
                      ]}
                    />
                    <Bar
                      dataKey="revenue"
                      fill="var(--chart-bar)"
                      radius={[8, 8, 0, 0]}
                      maxBarSize={52}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <table className="sr-only">
                <caption>Revenue by crop category</caption>
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.revenueByCategory.map((row) => (
                    <tr key={row.category}>
                      <td>{row.category}</td>
                      <td>{formatTaka(row.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      </section>
    </>
  );
}
