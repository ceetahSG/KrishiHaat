"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { CreditCard } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pagination } from "@/components/shared/Pagination";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { TableScroll } from "@/components/shared/TableScroll";
import { apiFetch, isApiError } from "@/lib/api-client";
import { formatDate, formatTaka, formatTxnId } from "@/lib/format";
import { getPaymentResultBadge } from "@/lib/status";
import type { BuyerPaymentsResponse, PaymentBuyerView } from "@/types";

const PAGE_LIMIT = 10;

export function UserPaymentsClient() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const pageParam = Number(searchParams.get("page") ?? "1");
  const currentPage =
    Number.isInteger(pageParam) && pageParam >= 1 ? pageParam : 1;

  const [attempt, setAttempt] = React.useState(0);
  const requestKey = `${currentPage}:${attempt}`;
  const [state, setState] = React.useState<{
    key: string;
    payments: PaymentBuyerView[];
    total: number;
    totalPages: number;
    error: string | null;
  }>({ key: "", payments: [], total: 0, totalPages: 1, error: null });

  React.useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({
      page: String(currentPage),
      limit: String(PAGE_LIMIT),
    });

    apiFetch<BuyerPaymentsResponse>(`/api/payments/my?${params.toString()}`)
      .then((res) => {
        if (cancelled) return;
        setState({
          key: requestKey,
          payments: res.payments,
          total: res.total,
          totalPages: Math.max(1, res.totalPages),
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setState({
          key: requestKey,
          payments: [],
          total: 0,
          totalPages: 1,
          error: isApiError(err)
            ? err.message
            : "Could not load your payment history.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [currentPage, requestKey]);

  const loading = state.key !== requestKey;
  const { payments, total, totalPages, error } = state;

  function getPageHref(page: number): string {
    return page > 1 ? `${pathname}?page=${page}` : pathname;
  }

  return (
    <>
      <PageHeader
        title="Payment history"
        subtitle="Payment attempts tied to your pre-orders. Demo fixtures are labeled and are not real payments."
      />

      <section className="dash-card" aria-label="Payment history">
        <div className="dash-card__body pt-4">
          {loading ? (
            <div className="space-y-3 py-4" aria-busy="true" aria-label="Loading payments">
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
          ) : payments.length === 0 ? (
            <EmptyState
              icon={<CreditCard className="icon" aria-hidden="true" />}
              title="No payments yet."
              description="Valid, failed and cancelled payment records will appear here with their transaction IDs and methods."
            />
          ) : (
            <>
              <TableScroll label="Payment history">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Transaction ID</th>
                      <th>Crop</th>
                      <th>Payment method</th>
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
                    getPageHref={getPageHref}
                    summary={`Showing ${payments.length} of ${total} payments`}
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
