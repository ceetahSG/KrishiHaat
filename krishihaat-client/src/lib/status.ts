/**
 * Single source of truth for status labels and tones used by `StatusBadge`
 * (DESIGN_SYSTEM §3.3 / §5.2). Every order, payment and batch badge reads from
 * these maps — never hard-code tone/label pairs in page components.
 */

import type {
  BatchStatus,
  OrderStatus,
  PaymentResult,
  PaymentStatus,
} from "@/lib/constants";
import { formatDate } from "@/lib/format";
import type {
  BatchOrderClosedReason,
  BatchView,
} from "@/types";

export type StatusTone =
  | "open"
  | "info"
  | "warn"
  | "success"
  | "danger"
  | "rose"
  | "refund"
  | "neutral";

export interface StatusPresentation {
  label: string;
  tone: StatusTone;
}

export const ORDER_STATUS_BADGES: Record<OrderStatus, StatusPresentation> = {
  pending: { label: "Pending", tone: "neutral" },
  confirmed: { label: "Confirmed", tone: "info" },
  dispatched: { label: "Dispatched", tone: "warn" },
  delivered: { label: "Delivered", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
  cancelled: { label: "Cancelled", tone: "rose" },
};

export const PAYMENT_STATUS_BADGES: Record<PaymentStatus, StatusPresentation> = {
  unpaid: { label: "Unpaid", tone: "neutral" },
  paid: { label: "Paid", tone: "success" },
  refund_pending: { label: "Refund pending", tone: "refund" },
};

export const PAYMENT_RESULT_BADGES: Record<PaymentResult, StatusPresentation> = {
  VALID: { label: "Valid", tone: "success" },
  FAILED: { label: "Failed", tone: "danger" },
  CANCELLED: { label: "Cancelled", tone: "rose" },
};

export const BATCH_STATUS_BADGES: Record<BatchStatus, StatusPresentation> = {
  open: { label: "Booking open", tone: "open" },
  dispatched: { label: "Dispatched", tone: "info" },
  delivered: { label: "Delivered", tone: "success" },
  cancelled: { label: "Cancelled", tone: "rose" },
};

export function getOrderStatusBadge(status: OrderStatus): StatusPresentation {
  return ORDER_STATUS_BADGES[status] ?? { label: status, tone: "neutral" };
}

export function getPaymentStatusBadge(
  paymentStatus: PaymentStatus,
): StatusPresentation {
  return (
    PAYMENT_STATUS_BADGES[paymentStatus] ?? {
      label: paymentStatus,
      tone: "neutral",
    }
  );
}

/** Gateway payment record result (VALID / FAILED / CANCELLED). */
export function getPaymentResultBadge(
  status: PaymentResult,
): StatusPresentation {
  return (
    PAYMENT_RESULT_BADGES[status] ?? { label: status, tone: "neutral" }
  );
}

export function getBatchStatusBadge(status: BatchStatus): StatusPresentation {
  return BATCH_STATUS_BADGES[status] ?? { label: status, tone: "neutral" };
}

export type BatchBadgeSource = Pick<
  BatchView,
  "status" | "orderable" | "soldOut" | "harvestDate" | "orderClosedReason"
>;

/**
 * Display badge for a batch, including derived states. Precedence follows the
 * server's `orderClosedReason`: not_open → harvest_passed → sold_out.
 */
export function getBatchDisplayBadge(batch: BatchBadgeSource): StatusPresentation {
  const reason: BatchOrderClosedReason | null =
    batch.orderClosedReason ??
    (!batch.orderable
      ? batch.status !== "open"
        ? "not_open"
        : new Date(batch.harvestDate).getTime() <= Date.now()
          ? "harvest_passed"
          : batch.soldOut
            ? "sold_out"
            : null
      : null);

  if (reason === "not_open") {
    return getBatchStatusBadge(batch.status);
  }
  if (reason === "harvest_passed") {
    return { label: "Harvest passed", tone: "rose" };
  }
  if (reason === "sold_out") {
    return { label: "Sold out", tone: "neutral" };
  }
  return { label: "Booking open", tone: "open" };
}

export interface BatchActionState {
  badge: StatusPresentation;
  /** Whether a buyer can start an order for this batch. */
  canOrder: boolean;
  /** Primary button label (enabled or disabled, per §6.4 state matrix). */
  actionLabel: string;
  /** Fine-print reason when the action is disabled, otherwise null. */
  finePrint: string | null;
}

/**
 * Buyer-facing batch state for cards and the order panel (DESIGN_SYSTEM §6.4).
 * Role gating (guest/operator/admin) is layered on by the caller.
 */
export function getBatchActionState(batch: BatchBadgeSource): BatchActionState {
  const badge = getBatchDisplayBadge(batch);
  const reason: BatchOrderClosedReason | null =
    batch.orderClosedReason ??
    (batch.orderable
      ? null
      : batch.status !== "open"
        ? "not_open"
        : new Date(batch.harvestDate).getTime() <= Date.now()
          ? "harvest_passed"
          : batch.soldOut
            ? "sold_out"
            : "not_open");

  if (reason === null) {
    return {
      badge,
      canOrder: true,
      actionLabel: "Pre-order Now",
      finePrint: null,
    };
  }

  if (reason === "sold_out") {
    return {
      badge,
      canOrder: false,
      actionLabel: "Sold out",
      finePrint: "This harvest sold out. Browse other open harvests.",
    };
  }

  if (reason === "harvest_passed") {
    return {
      badge,
      canOrder: false,
      actionLabel: "Harvest date has passed",
      finePrint: `The harvest window closed on ${formatDate(batch.harvestDate)}.`,
    };
  }

  // reason === "not_open"
  const stateCopy: Record<BatchStatus, string> = {
    open: "This batch is no longer accepting orders.",
    dispatched: "This batch has already been dispatched.",
    delivered: "This batch has been delivered.",
    cancelled: "This batch was cancelled by the grower.",
  };

  return {
    badge,
    canOrder: false,
    actionLabel: "Booking closed",
    finePrint: stateCopy[batch.status] ?? "This batch is not open for orders.",
  };
}
