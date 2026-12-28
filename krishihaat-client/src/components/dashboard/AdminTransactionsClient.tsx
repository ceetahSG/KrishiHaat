"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ReceiptText, Wallet } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pagination } from "@/components/shared/Pagination";
import { StatCard } from "@/components/shared/StatCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { TableScroll } from "@/components/shared/TableScroll";
import { apiFetch, isApiError } from "@/lib/api-client";
import { PAYMENT_RESULTS, type PaymentResult } from "@/lib/constants";
import {
  formatDate,
  formatMoneyValue,
  formatTaka,
  formatTxnId,
} from "@/lib/format";
import { getPaymentResultBadge } from "@/lib/status";
import { cn } from "@/lib/utils";
import type { AdminPaymentsResponse, PaymentAdminView } from "@/types";

const PAGE_LIMIT = 10;

const RESULT_LABELS: Record<PaymentResult, string> = {
  VALID: "Valid",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
};

export function AdminTransactionsClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const statusParam = searchParams.get("status") ?? "";
  const activeStatus = PAYMENT_RESULTS.includes(statusParam as PaymentResult)
    ? (statusParam as PaymentResult)
    : "";
  const pageParam = Number(searchParams.get("page") ?? "1");
  const currentPage =
    Number.isInteger(pageParam) && pageParam >= 1 ? pageParam : 1;

  const [attempt, setAttempt] = React.useState(0);
  const requestKey = `${activeStatus}:${currentPage}:${attempt}`;
  const [state, setState] = React.useState<{
    key: string;
    payments: PaymentAdminView[];
    total: number;
    totalPages: number;
    totalValidRevenue: number;
    error: string | null;
  }>({
    key: "",
    payments: [],
    total: 0,
    totalPages: 1,
    totalValidRevenue: 0,
    error: null,
  });

  React.useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({
      page: String(currentPage),
      limit: String(PAGE_LIMIT),
    });
    if (activeStatus) params.set("status", activeStatus);

    apiFetch<AdminPaymentsResponse>(`/api/admin/payments?${params.toString()}`)
      .then((res) => {
        if (!cancelled) {
          setState({
            key: requestKey,
            payments: res.payments,
            total: res.total,
            totalPages: Math.max(1, res.totalPages),
            totalValidRevenue: res.totalValidRevenue,
            error: null,
          });
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setState({
            key: requestKey,
            payments: [],
            total: 0,
            totalPages: 1,
            totalValidRevenue: 0,
            error: isApiError(err)
              ? err.message
              : "Could not load transactions.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeStatus, currentPage, requestKey]);

  const loading = state.key !== requestKey;
  const { payments, total, totalPages, totalValidRevenue, error } = state;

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
        title="Transactions"
        subtitle="SSLCommerz records and platform revenue. Seed fixtures are labeled and excluded from revenue."
      />

      <div className="stat-grid">
        <StatCard
          label="Total Valid Revenue"
          value={
            loading ? (
              "—"
            ) : (
              <>
                <span className="currency">৳</span>
                {formatMoneyValue(totalValidRevenue)}
              </>
            )
          }
          icon={<Wallet className="icon" />}
          tone="clay"
          meta="Sum of genuine VALID payments; seed fixtures are excluded"
        />
      </div>

      <section className="dash-card" aria-label="Payment transactions">
        <div className="dash-card__head">
          <div className="toolbar" role="group" aria-label="Filter payments by status">
            <button
              type="button"
              className={cn("chip", activeStatus === "" && "is-active")}
              aria-pressed={activeStatus === ""}
              onClick={() => router.push(buildHref("", 1))}
            >
              All
            </button>
            {PAYMENT_RESULTS.map((status) => (
              <button
                key={status}
                type="button"
                className={cn("chip", activeStatus === status && "is-active")}
                aria-pressed={activeStatus === status}
                onClick={() => router.push(buildHref(status, 1))}
              >
                {RESULT_LABELS[status]}
              </button>
            ))}
          </div>
        </div>

        <div className="dash-card__body">
          {loading ? (
            <div className="space-y-3 py-4" aria-busy="true" aria-label="Loading transactions">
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
          ) : payments.length === 0 ? (
            <EmptyState
              icon={<ReceiptText className="icon" aria-hidden="true" />}
              title="No payment records found."
              description="Try clearing the status filter to inspect all gateway transactions."
              action={
                activeStatus ? (
                  <button
                    type="button"
                    className="btn btn--outline"
                    onClick={() => router.push(buildHref("", 1))}
                  >
                    Show all transactions
                  </button>
                ) : undefined
              }
            />
          ) : (
            <>
              <TableScroll label="Payment transactions">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Transaction ID</th>
                      <th>Crop</th>
                      <th>Buyer &amp; operator</th>
                      <th>Method</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((payment) => {
                      const badge = getPaymentResultBadge(payment.status);
                      return (
                        <tr key={payment._id}>
                          <td className="font-mono text-xs font-semibold text-harvest-ink">
                            {formatTxnId(payment.tranId)}
                          </td>
                          <td>{payment.cropName}</td>
                          <td>
                            <div className="text-xs text-harvest-ink">
                              Buyer: {payment.buyerEmail}
                            </div>
                            <div className="text-xs text-harvest-ink-faint">
                              Operator: {payment.operatorEmail}
                            </div>
                          </td>
                          <td>{payment.cardType || "SSLCommerz"}</td>
                          <td className="tabular-nums font-semibold">
                            {formatTaka(payment.amount)}
                          </td>
                          <td>
                            <StatusBadge tone={badge.tone} label={badge.label} />
                            {payment.isTestFixture ? (
                              <div className="mt-1 text-xs font-semibold text-harvest-warning">
                                Demo fixture — not a real payment
                              </div>
                            ) : null}
                          </td>
                          <td>{formatDate(payment.createdAt)}</td>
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
                    summary={`Showing ${payments.length} of ${total} transactions`}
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
