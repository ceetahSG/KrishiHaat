export const ROLES = ["user", "operator", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const CROP_CATEGORIES = [
  "Fruit",
  "Vegetable",
  "Rice & Grain",
  "Fish",
  "Honey & Dairy",
  "Spice",
] as const;
export type CropCategory = (typeof CROP_CATEGORIES)[number];

export const BATCH_STATUS = ["open", "dispatched", "delivered", "cancelled"] as const;
export type BatchStatus = (typeof BATCH_STATUS)[number];

export const ORDER_STATUS = [
  "pending",
  "confirmed",
  "dispatched",
  "delivered",
  "failed",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUS)[number];

export const PAYMENT_STATUS = ["unpaid", "paid", "refund_pending"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUS)[number];

export const PAYMENT_RESULT = ["VALID", "FAILED", "CANCELLED"] as const;
export type PaymentResult = (typeof PAYMENT_RESULT)[number];

export const CURRENCY = "BDT" as const;

export const MAX_KG = 1_000_000;
export const MAX_PRICE_PER_KG = 1_000_000;
export const MAX_DELIVERY_CHARGE = 100_000;
