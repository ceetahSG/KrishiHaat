"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Package } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pagination } from "@/components/shared/Pagination";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { TableScroll } from "@/components/shared/TableScroll";
import { apiFetch, isApiError } from "@/lib/api-client";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/constants";
import { formatDate, formatKg, formatTaka } from "@/lib/format";
import { getOrderStatusBadge, getPaymentStatusBadge } from "@/lib/status";
import { cn } from "@/lib/utils";
import type { BuyerOrdersResponse, OrderBuyerView } from "@/types";

const PAGE_LIMIT = 10;

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  dispatched: "Dispatched",
  delivered: "Delivered",
  failed: "Failed",
  cancelled: "Cancelled",
};

export function UserOrdersClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const statusParam = searchParams.get("status") ?? "";
  const activeStatus = ORDER_STATUSES.includes(statusParam as OrderStatus)
    ? (statusParam as OrderStatus)
    : "";
  const pageParam = Number(searchParams.get("page") ?? "1");
  const currentPage =
    Number.isInteger(pageParam) && pageParam >= 1 ? pageParam : 1;

  const [attempt, setAttempt] = React.useState(0);
  const requestKey = `${activeStatus}:${currentPage}:${attempt}`;
  const [state, setState] = React.useState<{
    key: string;
    orders: OrderBuyerView[];
    total: number;
    totalPages: number;
    error: string | null;
  }>({ key: "", orders: [], total: 0, totalPages: 1, error: null });

  React.useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    params.set("page", String(currentPage));
    params.set("limit", String(PAGE_LIMIT));
    if (activeStatus) {
      params.set("status", activeStatus);
    }

    apiFetch<BuyerOrdersResponse>(`/api/orders/my?${params.toString()}`)
      .then((res) => {
        if (cancelled) return;
        setState({
          key: requestKey,
          orders: res.orders,
          total: res.total,
          totalPages: Math.max(1, res.totalPages),
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setState({
          key: requestKey,
          orders: [],
          total: 0,
          totalPages: 1,
          error: isApiError(err) ? err.message : "Could not load your orders.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [activeStatus, currentPage, requestKey]);

  const loading = state.key !== requestKey;
  const { orders, total, totalPages, error } = state;

  function buildHref(nextStatus: string, nextPage: number): string {
    const params = new URLSearchParams();
    if (nextStatus) params.set("status", nextStatus);
    if (nextPage > 1) params.set("page", String(nextPage));
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  }

  function handleStatusChange(nextStatus: string) {
    router.push(buildHref(nextStatus, 1));
  }

  return (
    <>
      <PageHeader
        title="My orders"
        subtitle="Track your reserved harvests and their delivery status."
        actions={
          <Link className="btn btn--primary" href="/batches">
            Browse harvests
          </Link>
        }
      />

      <section className="dash-card" aria-label="My orders">
        <div className="dash-card__head">
          <div className="toolbar" role="group" aria-label="Filter orders by status">
            <button
              type="button"
              className={cn("chip", activeStatus === "" && "is-active")}
              aria-pressed={activeStatus === ""}
              onClick={() => handleStatusChange("")}
            >
              All
            </button>
            {ORDER_STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                className={cn("chip", activeStatus === status && "is-active")}
                aria-pressed={activeStatus === status}
                onClick={() => handleStatusChange(status)}
              >
                {STATUS_LABELS[status]}
              </button>
            ))}
          </div>
        </div>

        <div className="dash-card__body">
          {loading ? (
            <div className="space-y-3 py-4" aria-busy="true" aria-label="Loading orders">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="skeleton-line skeleton-line--wide" />
              ))}
            </div>
          ) : error ? (
            <ErrorState
              description={error}
              onRetry={() => setAttempt((n) => n + 1)}
              homeHref="/dashboard/user"
              homeLabel="Back to overview"
            />
          ) : orders.length === 0 ? (
            <EmptyState
              icon={<Package className="icon" aria-hidden="true" />}
              title={
                activeStatus
                  ? `No ${STATUS_LABELS[activeStatus].toLowerCase()} orders.`
                  : "No orders yet."
              }
              description={
                activeStatus
                  ? "Try clearing the status filter to see all your pre-orders."
                  : "When you pre-order a harvest batch, it will appear here with its order and payment badges."
              }
              action={
                activeStatus ? (
                  <button
                    type="button"
                    className="btn btn--outline"
                    onClick={() => handleStatusChange("")}
                  >
                    Show all orders
                  </button>
                ) : (
                  <Link className="btn btn--outline" href="/batches">
                    Browse harvests
                  </Link>
                )
              }
            />
          ) : (
            <>
              <TableScroll label="My orders">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Harvest batch</th>
                      <th>Farm name</th>
                      <th>Quantity &amp; amount</th>
                      <th>Harvest date</th>
                      <th>Order status</th>
                      <th>Payment status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => {
                      const orderBadge = getOrderStatusBadge(order.status);
                      const paymentBadge = getPaymentStatusBadge(order.paymentStatus);
                      return (
                        <tr key={order._id}>
                          <td>
                            <div className="flex items-center gap-3">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={order.image}
                                alt=""
                                className="size-11 shrink-0 rounded-[10px] border border-harvest-chaff-soft object-cover"
                              />
                              <div className="min-w-0">
                                <Link
                                  href={`/batches/${order.batchId}`}
                                  className="block truncate font-semibold text-harvest-brand hover:underline"
                                >
                                  {order.batchTitle}
                                </Link>
                                <span className="text-xs text-harvest-ink-faint">
                                  {order.cropName}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td>{order.farmName}</td>
                          <td className="tabular-nums">
                            <div className="font-semibold text-harvest-ink">
                              {formatTaka(order.totalAmount)}
                            </div>
                            <div className="text-xs text-harvest-ink-faint">
                              {formatKg(order.quantityKg)}
                            </div>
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

              {totalPages > 1 ? (
                <div className="pt-4">
                  <Pagination
                    page={currentPage}
                    totalPages={totalPages}
                    getPageHref={(page) => buildHref(activeStatus, page)}
                    summary={`Showing ${orders.length} of ${total} orders`}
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
