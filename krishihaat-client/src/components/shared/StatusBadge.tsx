import type { BatchStatus, OrderStatus, PaymentResult, PaymentStatus } from "@/lib/constants";
import {
  getBatchDisplayBadge,
  getBatchStatusBadge,
  getOrderStatusBadge,
  getPaymentResultBadge,
  getPaymentStatusBadge,
  type BatchBadgeSource,
  type StatusTone,
} from "@/lib/status";
import { cn } from "@/lib/utils";

export interface StatusBadgeProps {
  tone: StatusTone;
  label: string;
  /** Hides the leading dot for transaction capsules. */
  plain?: boolean;
  /** Larger 13px variant for detail headers. */
  size?: "default" | "lg";
  className?: string;
}

/**
 * The single badge primitive for order, payment and batch statuses.
 * Labels and tones always come from `@/lib/status`; never inline tone pairs.
 */
export function StatusBadge({
  tone,
  label,
  plain = false,
  size = "default",
  className,
}: StatusBadgeProps) {
  return (
    <span
      data-slot="status-badge"
      className={cn(
        "status",
        `status--${tone}`,
        plain && "status--plain",
        size === "lg" && "status--lg",
        className,
      )}
    >
      {label}
    </span>
  );
}

type BadgeExtras = Pick<StatusBadgeProps, "plain" | "size" | "className">;

export function OrderStatusBadge({
  status,
  ...extras
}: { status: OrderStatus } & BadgeExtras) {
  return <StatusBadge {...getOrderStatusBadge(status)} {...extras} />;
}

export function PaymentStatusBadge({
  status,
  ...extras
}: { status: PaymentStatus } & BadgeExtras) {
  return <StatusBadge {...getPaymentStatusBadge(status)} {...extras} />;
}

export function PaymentResultBadge({
  status,
  ...extras
}: { status: PaymentResult } & BadgeExtras) {
  return <StatusBadge {...getPaymentResultBadge(status)} {...extras} />;
}

export function BatchStatusBadge({
  status,
  ...extras
}: { status: BatchStatus } & BadgeExtras) {
  return <StatusBadge {...getBatchStatusBadge(status)} {...extras} />;
}

/** Includes derived states: Sold out and Harvest passed. */
export function BatchDisplayBadge({
  batch,
  ...extras
}: { batch: BatchBadgeSource } & BadgeExtras) {
  return <StatusBadge {...getBatchDisplayBadge(batch)} {...extras} />;
}
