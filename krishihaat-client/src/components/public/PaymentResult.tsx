"use client";

import * as React from "react";
import Link from "next/link";
import { apiFetch, isApiError } from "@/lib/api-client";
import type { OrderBuyerView, OrderDetailResponse } from "@/types";

type PaymentResultState =
  | { status: "loading" }
  | { status: "unknown" }
  | { status: "error"; message: string }
  | { status: "ready"; order: OrderBuyerView };

function paymentCopy(
  state: PaymentResultState,
  resultHint: string | undefined,
): { eyebrow: string; heading: string; message: string } {
  if (state.status === "loading") {
    return {
      eyebrow: "Checking your order",
      heading: "We’re checking the payment result.",
      message: "Your order status is being loaded from your account.",
    };
  }

  if (state.status === "unknown") {
    return {
      eyebrow: "Payment status",
      heading: "We couldn’t confirm the result.",
      message:
        "Check My Orders before trying again, so you don’t place a duplicate order.",
    };
  }

  if (state.status === "error") {
    return {
      eyebrow: "Order status unavailable",
      heading: "We couldn’t check your order.",
      message: `${state.message} Check My Orders before trying again, so you don’t place a duplicate order.`,
    };
  }

  if (
    state.order.isTestFixture
  ) {
    return {
      eyebrow: "Demo record",
      heading: "This is a seeded example order.",
      message:
        "Demo payment records are for testing only and do not represent real SSLCommerz transactions or a live payment.",
    };
  }

  if (
    state.order.paymentStatus === "refund_pending" &&
    state.order.status === "cancelled"
  ) {
    return {
      eyebrow: "Refund pending",
      heading: "The harvest sold out.",
      message:
        "Your payment was validated, but the batch sold out before we could reserve your kilograms. The order was cancelled and your refund is pending.",
    };
  }

  if (state.order.paymentStatus === "paid") {
    return {
      eyebrow: "Payment confirmed",
      heading: "Your harvest is reserved.",
      message:
        "Your payment was confirmed and the batch stock is reserved. You can review your order in My Orders.",
    };
  }

  if (
    resultHint === "processing" &&
    state.order.status === "pending" &&
    state.order.paymentStatus === "unpaid"
  ) {
    return {
      eyebrow: "Payment processing",
      heading: "We’re checking your payment.",
      message:
        "Your payment confirmation is still processing. Your order is not confirmed yet; check My Orders again shortly.",
    };
  }

  return {
    eyebrow: "Payment status",
    heading: "We couldn’t confirm the result.",
    message:
      "Check My Orders before trying again, so you don’t place a duplicate order.",
  };
}

export function PaymentResult({
  orderId,
  resultHint,
}: {
  orderId: string | undefined;
  resultHint: string | undefined;
}) {
  const [state, setState] = React.useState<PaymentResultState>({
    status: orderId ? "loading" : "unknown",
  });

  React.useEffect(() => {
    if (!orderId) {
      return;
    }

    let cancelled = false;
    apiFetch<OrderDetailResponse>(
      `/api/orders/${encodeURIComponent(orderId)}`,
    )
      .then((response) => {
        if (!cancelled) {
          setState({ status: "ready", order: response.order });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          if (isApiError(error) && error.status === 404) {
            setState({ status: "unknown" });
          } else {
            setState({
              status: "error",
              message: isApiError(error)
                ? error.message
                : "We couldn’t reach the order service.",
            });
          }
        }
      });

    return () => {
      cancelled = true;
    };
  }, [orderId]);

  const copy = paymentCopy(state, resultHint);

  return (
    <section className="section">
      <div className="container">
        <div
          className="form-card mx-auto max-w-xl text-center"
          aria-busy={state.status === "loading"}
        >
          <p className="eyebrow justify-center">{copy.eyebrow}</p>
          <h1 className="t-display-sm mt-2">{copy.heading}</h1>
          <p className="t-muted mt-3 text-sm leading-relaxed" role="status">
            {copy.message}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link className="btn btn--primary" href="/dashboard/user/orders">
              My Orders
            </Link>
            <Link className="btn btn--outline" href="/batches">
              Browse Harvests
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
