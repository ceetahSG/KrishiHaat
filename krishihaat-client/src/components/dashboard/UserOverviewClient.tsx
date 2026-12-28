"use client";

import * as React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Package,
  Scale,
  Wallet,
} from "lucide-react";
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
import { getOrderStatusBadge, getPaymentStatusBadge } from "@/lib/status";
import type {
  BuyerOrdersResponse,
  BuyerStatsResponse,
  OrderBuyerView,
} from "@/types";

export function UserOverviewClient() {
  const [state, setState] = React.useState<{
    status: "loading" | "error" | "ready";
    stats: BuyerStatsResponse | null;
    recentOrders: OrderBuyerView[];
    error: string | null;
  }>({ status: "loading", stats: null, recentOrders: [], error: null });
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    let cancelled = false;

    Promise.all([
      apiFetch<BuyerStatsResponse>("/api/orders/my/stats"),
      apiFetch<BuyerOrdersResponse>("/api/orders/my?limit=5"),
    ])
      .then(([statsRes, ordersRes]) => {
        if (cancelled) return;
        setState({
          status: "ready",
          stats: statsRes,
          recentOrders: ordersRes.orders,
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setState({
          status: "error",
          stats: null,
          recentOrders: [],
          error: isApiError(err)
            ? err.message
            : "Could not load your buyer overview.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const loading = state.status === "loading";
  const { stats, recentOrders, error } = state;

  if (loading) {
    return (
      <>
        <PageHeader
          title="Buyer overview"
          subtitle="Your harvest ledger at a glance."
          actions={
            <Link className="btn btn--primary" href="/batches">
              Browse harvests
            </Link>
          }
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
          title="Buyer overview"
          subtitle="Your harvest ledger at a glance."
        />
        <ErrorState
          description={error ?? "Could not load your buyer overview."}
          onRetry={() => {
            setState({ status: "loading", stats: null, recentOrders: [], error: null });
            setAttempt((n) => n + 1);
          }}
          homeHref="/batches"
          homeLabel="Browse harvests"
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Buyer overview"
        subtitle="Your harvest ledger at a glance."
        actions={
          <Link className="btn btn--primary" href="/batches">
            Browse harvests
          </Link>
        }
      />

      <div className="stat-grid">
        <StatCard
          label="Total Orders"
          value={formatNumber(stats.totalOrders)}
          icon={<Package className="icon" />}
          tone="forest"
          meta="All pre-orders placed"
        />
        <StatCard
          label="Active Orders"
          value={formatNumber(stats.activeOrders)}
          icon={<CheckCircle2 className="icon" />}
          tone="info"
          meta="Confirmed & awaiting delivery"
        />
        <StatCard
          label="Total Kg Purchased"
          value={formatKg(stats.totalKgPurchased)}
          icon={<Scale className="icon" />}
          tone="mango"
          meta="Paid harvest reservations"
        />
        <StatCard
          label="Total Spent"
          value={
            <>
              <span className="currency">৳</span>
              {formatMoneyValue(stats.totalSpent)}
            </>
          }
          icon={<Wallet className="icon" />}
          tone="clay"
          meta="Including delivery"
        />
      </div>

      <section className="dash-card" aria-label="Recent orders">
        <div className="dash-card__head">
          <div>
            <h2 className="dash-card__title">Recent pre-orders</h2>
            <p className="dash-card__sub">
              Your latest harvest reservations and payment status.
            </p>
          </div>
          {recentOrders.length > 0 ? (
            <Link className="btn btn--outline btn--sm" href="/dashboard/user/orders">
              View all orders
            </Link>
          ) : null}
        </div>

        <div className="dash-card__body">
          {recentOrders.length === 0 ? (
            <EmptyState
              icon={<Package className="icon" aria-hidden="true" />}
              title="No orders yet."
              description="Pre-order a harvest batch to see your active reservations, totals and payment progress here."
              action={
                <Link className="btn btn--outline" href="/batches">
                  Browse harvests
                </Link>
              }
            />
          ) : (
            <TableScroll label="Recent pre-orders">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Batch</th>
                    <th>Farm</th>
                    <th>Quantity &amp; amount</th>
                    <th>Harvest date</th>
                    <th>Order status</th>
                    <th>Payment</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => {
                    const orderBadge = getOrderStatusBadge(order.status);
                    const paymentBadge = getPaymentStatusBadge(order.paymentStatus);
                    return (
                      <tr key={order._id}>
                        <td>
                          <Link
                            href={`/batches/${order.batchId}`}
                            className="font-semibold text-harvest-brand hover:underline"
                          >
                            {order.batchTitle}
                          </Link>
                        </td>
                        <td>{order.farmName}</td>
                        <td className="tabular-nums">
                          {formatKg(order.quantityKg)} · {formatTaka(order.totalAmount)}
                        </td>
                        <td>{formatDate(order.harvestDate)}</td>
                        <td>
                          <StatusBadge tone={orderBadge.tone} label={orderBadge.label} />
                        </td>
                        <td>
                          <StatusBadge tone={paymentBadge.tone} label={paymentBadge.label} />
                          {order.isTestFixture ? (
                            <div className="mt-1 text-xs font-semibold text-harvest-warning">
                              Demo fixture — not a real payment
                            </div>
                          ) : null}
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
