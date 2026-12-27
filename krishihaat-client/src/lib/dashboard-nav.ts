import {
  ROLE_DASHBOARD_PATHS,
  type Role,
} from "@/lib/constants";

export type DashboardNavIcon =
  | "overview"
  | "orders"
  | "payments"
  | "profile"
  | "batches"
  | "add-batch"
  | "crops"
  | "users"
  | "transactions";

export interface DashboardNavItem {
  href: string;
  label: string;
  icon: DashboardNavIcon;
}

export const DASHBOARD_NAV: Record<Role, readonly DashboardNavItem[]> = {
  user: [
    { href: "/dashboard/user", label: "Overview", icon: "overview" },
    { href: "/dashboard/user/orders", label: "My orders", icon: "orders" },
    {
      href: "/dashboard/user/payments",
      label: "Payment history",
      icon: "payments",
    },
    { href: "/dashboard/profile", label: "Profile", icon: "profile" },
  ],
  operator: [
    { href: "/dashboard/operator", label: "Overview", icon: "overview" },
    {
      href: "/dashboard/operator/add-batch",
      label: "Add batch",
      icon: "add-batch",
    },
    {
      href: "/dashboard/operator/my-batches",
      label: "My batches",
      icon: "batches",
    },
    { href: "/dashboard/profile", label: "Profile", icon: "profile" },
  ],
  admin: [
    { href: "/dashboard/admin", label: "Overview", icon: "overview" },
    { href: "/dashboard/admin/crops", label: "Crops", icon: "crops" },
    { href: "/dashboard/admin/users", label: "Users", icon: "users" },
    { href: "/dashboard/admin/batches", label: "Batches", icon: "batches" },
    {
      href: "/dashboard/admin/transactions",
      label: "Transactions",
      icon: "transactions",
    },
    { href: "/dashboard/profile", label: "Profile", icon: "profile" },
  ],
};

/**
 * Returns the role that owns a `/dashboard/...` URL, or null for shared routes
 * (`/dashboard`, `/dashboard/profile`).
 */
export function getExpectedRoleForPath(pathname: string): Role | null {
  if (
    pathname === "/dashboard/user" ||
    pathname.startsWith("/dashboard/user/")
  ) {
    return "user";
  }
  if (
    pathname === "/dashboard/operator" ||
    pathname.startsWith("/dashboard/operator/")
  ) {
    return "operator";
  }
  if (
    pathname === "/dashboard/admin" ||
    pathname.startsWith("/dashboard/admin/")
  ) {
    return "admin";
  }
  return null;
}

export function isDashboardNavActive(
  pathname: string,
  href: string,
  role: Role,
): boolean {
  if (href === ROLE_DASHBOARD_PATHS[role]) {
    return pathname === href || pathname === "/dashboard";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Supporting topbar overline title for the current dashboard route. */
export function getDashboardTopbarTitle(pathname: string): string {
  if (pathname === "/dashboard/profile") {
    return "Profile";
  }
  if (pathname === "/dashboard/user") {
    return "Overview";
  }
  if (pathname.startsWith("/dashboard/user/orders")) {
    return "My orders";
  }
  if (pathname.startsWith("/dashboard/user/payments")) {
    return "Payment history";
  }
  if (pathname === "/dashboard/operator") {
    return "Overview";
  }
  if (pathname.startsWith("/dashboard/operator/add-batch")) {
    return "Add batch";
  }
  if (pathname.startsWith("/dashboard/operator/my-batches/")) {
    return "Batch orders";
  }
  if (pathname.startsWith("/dashboard/operator/my-batches")) {
    return "My batches";
  }
  if (pathname === "/dashboard/admin") {
    return "Overview";
  }
  if (pathname.startsWith("/dashboard/admin/crops")) {
    return "Crops";
  }
  if (pathname.startsWith("/dashboard/admin/users")) {
    return "Users";
  }
  if (pathname.startsWith("/dashboard/admin/batches")) {
    return "Batches";
  }
  if (pathname.startsWith("/dashboard/admin/transactions")) {
    return "Transactions";
  }
  if (pathname === "/dashboard") {
    return "Dashboard";
  }
  return "Overview";
}

export const SIDEBAR_CONTEXT: Record<
  Role,
  { avatarTone: "mango" | "clay"; secondary: string; title: string }
> = {
  user: {
    avatarTone: "mango",
    title: "Buyer workspace",
    secondary: "Season 2026–27",
  },
  operator: {
    avatarTone: "mango",
    title: "Grower workspace",
    secondary: "Season 2026–27",
  },
  admin: {
    avatarTone: "clay",
    title: "Platform admin",
    secondary: "KrishiHaat operations",
  },
};

export const SIDEBAR_NOTES: Record<
  Role,
  { title: string; body: string; linkLabel: string; linkHref: string }
> = {
  user: {
    title: "Harvest reminder",
    body: "Open harvests sell out before picking day. Reserve your share in kilograms while bookings are open.",
    linkLabel: "Browse open harvests",
    linkHref: "/batches",
  },
  operator: {
    title: "Payout note",
    body: "Valid SSLCommerz payments settle weekly to your registered bKash or bank account.",
    linkLabel: "How payouts work",
    linkHref: "/about",
  },
  admin: {
    title: "Review queue",
    body: "Operators waiting for verification appear in Manage users. Approvals unlock batch creation.",
    linkLabel: "Open users",
    linkHref: "/dashboard/admin/users",
  },
};
