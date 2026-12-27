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

export const BATCH_STATUSES = [
  "open",
  "dispatched",
  "delivered",
  "cancelled",
] as const;
export type BatchStatus = (typeof BATCH_STATUSES)[number];

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "dispatched",
  "delivered",
  "failed",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = ["unpaid", "paid", "refund_pending"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_RESULTS = ["VALID", "FAILED", "CANCELLED"] as const;
export type PaymentResult = (typeof PAYMENT_RESULTS)[number];

export const CURRENCY = "BDT" as const;

export const MAX_KG = 1_000_000;
export const MAX_PRICE_PER_KG = 1_000_000;
export const MAX_DELIVERY_CHARGE = 100_000;

export const BATCH_SORT_OPTIONS = [
  { value: "harvestDate-asc", label: "Harvest date: soonest" },
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
] as const;
export type BatchSort = (typeof BATCH_SORT_OPTIONS)[number]["value"];

export const DEFAULT_BATCH_SORT: BatchSort = "harvestDate-asc";
export const BATCH_PAGE_SIZE = 9;
export const HOME_BATCH_LIMIT = 6;
export const MAX_SEARCH_LENGTH = 80;
export const MAX_QUERY_LIMIT = 100;

export const ROLE_LABELS: Record<Role, string> = {
  user: "User",
  operator: "Operator",
  admin: "Admin",
};

/** Sidebar / footer role labels per DESIGN_SYSTEM §7.1. */
export const ROLE_CONTEXT_LABELS: Record<Role, string> = {
  user: "Buyer",
  operator: "Operator",
  admin: "Admin",
};

export const ROLE_DASHBOARD_PATHS: Record<Role, string> = {
  user: "/dashboard/user",
  operator: "/dashboard/operator",
  admin: "/dashboard/admin",
};

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

export function isCropCategory(value: unknown): value is CropCategory {
  return (
    typeof value === "string" &&
    (CROP_CATEGORIES as readonly string[]).includes(value)
  );
}

/** Public navigation links (DESIGN_SYSTEM §6.1). */
export const PUBLIC_NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/batches", label: "Harvest Batches" },
  { href: "/assistant", label: "AI Assistant" },
  { href: "/about", label: "About" },
] as const;

/** Footer crop-category links (DESIGN_SYSTEM §6.6). */
export const FOOTER_CATEGORY_LINKS = CROP_CATEGORIES.map((category) => ({
  label: category,
  href: `/batches?category=${encodeURIComponent(category)}`,
}));
