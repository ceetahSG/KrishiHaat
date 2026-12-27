import {
  ROLE_DASHBOARD_PATHS,
  type Role,
} from "@/lib/constants";

const DHAKA_TIME_ZONE = "Asia/Dhaka";
const LOCALE = "en-BD";

const wholeOrDecimalNumber = new Intl.NumberFormat(LOCALE, {
  maximumFractionDigits: 2,
});

const wholeNumber = new Intl.NumberFormat(LOCALE, {
  maximumFractionDigits: 0,
});

/**
 * Formats a BDT amount with the taka sign. Whole amounts drop decimals
 * (`৳1,260`); fractional amounts keep two places (`৳1,260.50`).
 */
export function formatTaka(amount: number | null | undefined): string {
  const value = typeof amount === "number" && Number.isFinite(amount) ? amount : 0;
  const isWhole = Math.abs(value - Math.round(value)) < 1e-9;
  const sign = value < 0 ? "−" : "";
  const formatted = new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(value));
  return `${sign}৳${formatted}`;
}

/** Numeric text without the taka sign, for stat values rendered with `.currency`. */
export function formatMoneyValue(amount: number | null | undefined): string {
  const value = typeof amount === "number" && Number.isFinite(amount) ? amount : 0;
  const isWhole = Math.abs(value - Math.round(value)) < 1e-9;
  return new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

/** Plain grouped number (`1,260`). */
export function formatNumber(value: number | null | undefined): string {
  return wholeOrDecimalNumber.format(
    typeof value === "number" && Number.isFinite(value) ? value : 0,
  );
}

/** Whole number without decimals (`420`). */
export function formatWholeNumber(value: number | null | undefined): string {
  return wholeNumber.format(
    typeof value === "number" && Number.isFinite(value) ? value : 0,
  );
}

/** `500 kg`, `2.5 kg`. */
export function formatKg(kg: number | null | undefined): string {
  return `${wholeOrDecimalNumber.format(
    typeof kg === "number" && Number.isFinite(kg) ? kg : 0,
  )} kg`;
}

function toDate(value: string | Date): Date | null {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** `10 Jun 2027` — two-digit day, calendar date in Asia/Dhaka. */
export function formatDate(value: string | Date | null | undefined): string {
  if (value === null || value === undefined) {
    return "—";
  }
  const date = toDate(value);
  if (!date) {
    return "—";
  }
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: DHAKA_TIME_ZONE,
  }).format(date);
}

/** `10 Jun` — two-digit day, month and no year. */
export function formatDateShort(value: string | Date | null | undefined): string {
  if (value === null || value === undefined) {
    return "—";
  }
  const date = toDate(value);
  if (!date) {
    return "—";
  }
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    timeZone: DHAKA_TIME_ZONE,
  }).format(date);
}

/** `10` — day of month in Asia/Dhaka. */
export function formatDayNumber(value: string | Date | null | undefined): string {
  if (value === null || value === undefined) {
    return "—";
  }
  const date = toDate(value);
  if (!date) {
    return "—";
  }
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    timeZone: DHAKA_TIME_ZONE,
  }).format(date);
}

/** `JUN` — uppercase short month in Asia/Dhaka. */
export function formatMonthShort(value: string | Date | null | undefined): string {
  if (value === null || value === undefined) {
    return "—";
  }
  const date = toDate(value);
  if (!date) {
    return "—";
  }
  return new Intl.DateTimeFormat("en-GB", {
    month: "short",
    timeZone: DHAKA_TIME_ZONE,
  })
    .format(date)
    .toUpperCase();
}

/** `Updated 10:42am` style time, Asia/Dhaka. */
export function formatTimeShort(value: string | Date | null | undefined): string {
  if (value === null || value === undefined) {
    return "—";
  }
  const date = toDate(value);
  if (!date) {
    return "—";
  }
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: DHAKA_TIME_ZONE,
  })
    .format(date)
    .replace(/\s+/g, "")
    .toLowerCase();
}

/** `#KH-M9X2K1-4F9A2C` — visible order/transaction reference. */
export function formatTxnId(tranId: string | null | undefined): string {
  if (!tranId) {
    return "—";
  }
  return tranId.startsWith("#") ? tranId : `#${tranId}`;
}

/** Initials for avatars: "Rahim Uddin" → "RU", "Barind Mango Growers" → "BM". */
export function getInitials(name: string | null | undefined): string {
  const parts = (name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) {
    return "KH";
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getFirstName(name: string | null | undefined): string {
  const trimmed = (name ?? "").trim();
  if (!trimmed) {
    return "there";
  }
  return trimmed.split(/\s+/)[0];
}

/** Role dashboard path (`/dashboard/user|operator|admin`), safe fallback. */
export function getRoleDashboardPath(role: string | null | undefined): string {
  if (role === "user" || role === "operator" || role === "admin") {
    return ROLE_DASHBOARD_PATHS[role as Role];
  }
  return "/dashboard";
}

/* --------------------------- Safe redirect paths ------------------------ */

const INTERNAL_ORIGIN = "http://krishihaat.local";

/**
 * Accepts only same-origin absolute paths such as `/batches?page=2`.
 * Rejects protocol-relative (`//evil.com`), backslash tricks, control
 * characters and external URLs.
 */
export function isSafeRedirectPath(value: string | null | undefined): value is string {
  if (typeof value !== "string") {
    return false;
  }
  const trimmed = value.trim();
  if (!trimmed || !trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return false;
  }
  if (trimmed.includes("\\") || /[\u0000-\u001f\u007f]/.test(trimmed)) {
    return false;
  }
  try {
    const url = new URL(trimmed, INTERNAL_ORIGIN);
    return url.origin === INTERNAL_ORIGIN;
  } catch {
    return false;
  }
}

/** Returns the safe path or the fallback (`/dashboard` by default). */
export function getSafeRedirectPath(
  value: string | null | undefined,
  fallback = "/dashboard",
): string {
  return isSafeRedirectPath(value) ? value.trim() : fallback;
}

/** Builds `/login?redirect=<encoded internal path>` for unauthenticated visits. */
export function buildLoginHref(pathnameWithSearch: string): string {
  const target = isSafeRedirectPath(pathnameWithSearch)
    ? pathnameWithSearch
    : "/dashboard";
  return `/login?redirect=${encodeURIComponent(target)}`;
}

/**
 * Chooses where to send a user after login/registration: a safe internal
 * `redirect` target when present (excluding auth pages to avoid loops),
 * otherwise the user's role dashboard.
 */
export function resolvePostAuthPath(
  redirectParam: string | null | undefined,
  role: string | null | undefined,
): string {
  const rolePath = getRoleDashboardPath(role);
  if (!isSafeRedirectPath(redirectParam)) {
    return rolePath;
  }
  const target = redirectParam.trim();
  const pathname = target.split(/[?#]/, 1)[0];
  if (pathname === "/login" || pathname === "/register") {
    return rolePath;
  }
  return target;
}

/**
 * Absolute callback URL for OAuth (`callbackURL`) on the client origin after
 * honouring a safe `redirect` target (or the role dashboard fallback).
 */
export function buildPostAuthCallbackUrl(
  origin: string,
  redirectParam: string | null | undefined,
  role: string | null | undefined,
): string {
  const target = resolvePostAuthPath(redirectParam, role);
  return new URL(target, origin).toString();
}

/** Today's Asia/Dhaka calendar date as `YYYY-MM-DD` for date inputs. */
export function getDhakaTodayString(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: DHAKA_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value]),
  );
  return `${values.year}-${values.month}-${values.day}`;
}

/** Earliest selectable harvest date (`tomorrow` in Asia/Dhaka) as YYYY-MM-DD. */
export function getMinHarvestDateString(now: Date = new Date()): string {
  const today = getDhakaTodayString(now);
  const [year, month, day] = today.split("-").map(Number);
  const tomorrow = new Date(Date.UTC(year, month - 1, day + 1));
  return tomorrow.toISOString().slice(0, 10);
}
