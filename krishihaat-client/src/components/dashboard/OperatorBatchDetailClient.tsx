"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Package,
  Scale,
  ShoppingBag,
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
  formatTxnId,
} from "@/lib/format";
import {
  getBatchStatusBadge,
  getOrderStatusBadge,
  getPaymentStatusBadge,
} from "@/lib/status";
import type { BatchOrdersResponse } from "@/types";

export function OperatorBatchDetailClient() {
  const params = useParams<{ id: string }>();
  const batchId = params?.id ?? "";

  const [attempt, setAttempt] = React.useState(0);
  const requestKey = `${batchId}:${attempt}`;
  const [state, setState] = React.useState<{
    key: string;
    data: BatchOrdersResponse | null;
    error: string | null;
  }>({ key: "", data: null, error: null });

  React.useEffect(() => {
    if (!batchId) return;
    let cancelled = false;

    apiFetch<BatchOrdersResponse>(
      `/api/batches/${encodeURIComponent(batchId)}/orders`,
    )
      .then((res) => {
        if (!cancelled) {
          setState({ key: requestKey, data: res, error: null });
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setState({
            key: requestKey,
            data: null,
            error: isApiError(err)
              ? err.message
              : "Could not load batch orders.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [batchId, requestKey]);

  const loading = Boolean(batchId) && state.key !== requestKey;
  const { data, error } = state;

  if (loading) {
    return (
      <>
        <PageHeader
          title="Batch orders"
          subtitle="Loading batch sales summary and buyer list…"
          actions={
            <Link className="btn btn--outline" href="/dashboard/operator/my-batches">
              My batches
            </Link>
          }
        />
        <div className="stat-grid" aria-busy="true" aria-label="Loading summary">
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

  if (error || !data) {
    return (
      <>
        <PageHeader
          title="Batch orders"
          subtitle="Review stock and incoming pre-orders for this harvest."
          actions={
            <Link className="btn btn--outline" href="/dashboard/operator/my-batches">
              My batches
            </Link>
          }
        />
        <ErrorState
          description={error ?? "Could not load batch orders."}
          onRetry={() => setAttempt((n) => n + 1)}
          homeHref="/dashboard/operator/my-batches"
          homeLabel="Back to my batches"
        />
      </>
    );
  }

  const { batch, summary, orders } = data;
  const batchBadge = getBatchStatusBadge(batch.status);

  return (
    <>
      <PageHeader
        title={batch.title}
        subtitle={`${batch.cropName} · Harvest ${formatDate(batch.harvestDate)} · ${formatTaka(batch.pricePerKg)} / kg`}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge tone={batchBadge.tone} label={batchBadge.label} />
            <Link className="btn btn--outline" href="/dashboard/operator/my-batches">
              My batches
            </Link>
          </div>
        }
      />

      <div className="stat-grid">
        <StatCard
          label="Total Orders"
          value={formatNumber(summary.totalOrders)}
          icon={<ShoppingBag className="icon" />}
          tone="forest"
          meta="Orders placed on this batch"
        />
        <StatCard
          label="Kg Sold"
          value={formatKg(summary.totalKgSold)}
          icon={<Scale className="icon" />}
          tone="mango"
          meta={`Of ${formatKg(batch.totalKg)} total`}
        />
        <StatCard
          label="Kg Left"
          value={formatKg(summary.kgLeft)}
          icon={<Package className="icon" />}
          tone="info"
          meta="Remaining stock"
        />
        <StatCard
          label="Batch Revenue"
          value={
            <>
              <span className="currency">৳</span>
              {formatMoneyValue(summary.revenue)}
            </>
          }
          icon={<Wallet className="icon" />}
          tone="clay"
          meta="From paid orders"
        />
      </div>

      <section className="dash-card" aria-label="Buyer orders">
        <div className="dash-card__head">
          <div>
            <h2 className="dash-card__title">Buyer list &amp; delivery details</h2>
            <p className="dash-card__sub">
              Phone, delivery district, address and payment status for each pre-order.
            </p>
          </div>
        </div>

        <div className="dash-card__body">
          {orders.length === 0 ? (
            <EmptyState
              icon={<Package className="icon" aria-hidden="true" />}
              title="No pre-orders on this batch yet."
              description="Once buyers reserve kilograms from this harvest, their delivery details and payment status will appear here."
              action={
                <Link
                  className="btn btn--outline"
                  href="/dashboard/operator/my-batches"
                >
                  Back to my batches
                </Link>
              }
            />
          ) : (
            <TableScroll label="Batch buyer orders">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Buyer</th>
                    <th>Delivery details</th>
                    <th>Quantity &amp; total</th>
                    <th>Transaction</th>
                    <th>Order status</th>
                    <th>Payment</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => {
                    const orderBadge = getOrderStatusBadge(order.status);
                    const paymentBadge = getPaymentStatusBadge(order.paymentStatus);
                    return (
                      <tr key={order._id}>
                        <td>
                          <div className="font-semibold text-harvest-ink">
                            {order.buyerName}
                          </div>
                          <div className="text-xs text-harvest-ink-faint">
                            {order.buyerPhone}
                          </div>
                        </td>
                        <td>
                          <div className="font-medium text-harvest-ink">
                            {order.deliveryDistrict}
                          </div>
                          <div className="max-w-xs text-xs text-harvest-ink-soft">
                            {order.deliveryAddress}
                          </div>
                        </td>
                        <td className="tabular-nums">
                          <div className="font-semibold text-harvest-ink">
                            {formatTaka(order.totalAmount)}
                          </div>
                          <div className="text-xs text-harvest-ink-faint">
                            {formatKg(order.quantityKg)}
                          </div>
                        </td>
                        <td className="font-mono text-xs">
                          <div>{formatTxnId(order.tranId)}</div>
                          <div className="text-harvest-ink-faint">
                            {formatDate(order.createdAt)}
                          </div>
                        </td>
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
