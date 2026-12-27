"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  ChevronLeft,
  CreditCard,
  Layers,
  LayoutDashboard,
  Package,
  Plus,
  ReceiptText,
  Sprout,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Brand } from "@/components/brand/Logo";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { ROLE_CONTEXT_LABELS } from "@/lib/constants";
import {
  DASHBOARD_NAV,
  SIDEBAR_CONTEXT,
  SIDEBAR_NOTES,
  isDashboardNavActive,
  type DashboardNavIcon,
} from "@/lib/dashboard-nav";
import { cn } from "@/lib/utils";
import type { UserSafe } from "@/types";

const NAV_ICONS: Record<DashboardNavIcon, LucideIcon> = {
  overview: LayoutDashboard,
  orders: Package,
  payments: CreditCard,
  profile: UserRound,
  batches: Layers,
  "add-batch": Plus,
  crops: Sprout,
  users: Users,
  transactions: ReceiptText,
};

export interface DashboardSidebarProps {
  id: string;
  user: UserSafe;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onNavigate: () => void;
  asideRef?: React.Ref<HTMLElement>;
  /** Removes the off-canvas drawer from the tab order while it is closed. */
  inert?: boolean;
}

/**
 * Role-aware sidebar chrome: brand lockup, workspace context, role navigation,
 * contextual note and account summary. Explicit `aria-label`s keep links named
 * when the CSS collapses labels into the icon rail or hides them.
 */
export function DashboardSidebar({
  id,
  user,
  collapsed,
  onToggleCollapse,
  onNavigate,
  asideRef,
  inert = false,
}: DashboardSidebarProps) {
  const pathname = usePathname();
  const role = user.role;
  const roleLabel = ROLE_CONTEXT_LABELS[role];
  const context = SIDEBAR_CONTEXT[role];
  const note = SIDEBAR_NOTES[role];
  const farmName = user.farmName?.trim();
  const district = user.district?.trim();

  const workspaceTitle =
    role === "operator" && farmName ? farmName : context.title;
  const workspaceSecondary =
    role === "operator" && district
      ? `${district} · ${context.secondary}`
      : context.secondary;

  return (
    <aside
      ref={asideRef}
      id={id}
      className="kh-side"
      aria-label={`${roleLabel} navigation`}
      inert={inert || undefined}
    >
      <div className="kh-side__brand">
        <Brand href="/" light ariaLabel="KrishiHaat — home" />
        <button
          className="kh-side__collapse"
          type="button"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          aria-controls={id}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={onToggleCollapse}
        >
          <ChevronLeft className="icon" aria-hidden="true" />
        </button>
      </div>

      <div className="kh-side__context">
        <UserAvatar
          name={user.name}
          image={user.image}
          tone={context.avatarTone}
        />
        <div className="kh-side__context-text">
          <strong>{workspaceTitle}</strong>
          <span>{workspaceSecondary}</span>
          <span className="dash-role-tag">{roleLabel}</span>
        </div>
      </div>

      <nav className="kh-side__nav" aria-label={`${roleLabel} dashboard`}>
        {DASHBOARD_NAV[role].map((item) => {
          const Icon = NAV_ICONS[item.icon];
          const active = isDashboardNavActive(pathname, item.href, role);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn("side-link", active && "is-active")}
              aria-current={active ? "page" : undefined}
              aria-label={item.label}
              title={item.label}
              onClick={onNavigate}
            >
              <Icon className="icon" aria-hidden="true" />
              <span className="side-link__label">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="kh-side__foot">
        <div className="side-note">
          <div className="side-note__title">{note.title}</div>
          <p>{note.body}</p>
          <Link href={note.linkHref} onClick={onNavigate}>
            {note.linkLabel}
            <ArrowRight className="icon icon--sm" aria-hidden="true" />
          </Link>
        </div>
        <div className="side-user">
          <UserAvatar name={user.name} image={user.image} />
          <div className="side-user__meta">
            <strong>{user.name}</strong>
            <span>
              {role === "operator" && farmName
                ? `${roleLabel} · ${farmName}`
                : user.email}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
