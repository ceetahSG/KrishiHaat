"use client";

import type * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  Globe,
  LogOut,
  Menu,
  UserRound,
} from "lucide-react";
import { useLogout } from "@/components/auth/use-logout";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { UserAvatar } from "@/components/shared/UserAvatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ROLE_CONTEXT_LABELS } from "@/lib/constants";
import { getDashboardTopbarTitle } from "@/lib/dashboard-nav";
import type { UserSafe } from "@/types";

export interface DashboardTopbarProps {
  user: UserSafe;
  menuOpen: boolean;
  onOpenMenu: () => void;
  menuButtonRef: React.RefObject<HTMLButtonElement | null>;
}

/**
 * Product top bar: mobile menu trigger, overline route title, public-site
 * link and the account menu (profile, dashboard overview, log out).
 */
export function DashboardTopbar({
  user,
  menuOpen,
  onOpenMenu,
  menuButtonRef,
}: DashboardTopbarProps) {
  const pathname = usePathname();
  const { logout, pending: logoutPending } = useLogout();
  const roleLabel = ROLE_CONTEXT_LABELS[user.role];
  const title = getDashboardTopbarTitle(pathname);

  return (
    <header className="kh-topbar">
      <button
        ref={menuButtonRef}
        className="icon-btn kh-topbar__menu"
        type="button"
        aria-label="Open dashboard menu"
        aria-expanded={menuOpen}
        aria-controls="dashboard-sidebar"
        onClick={onOpenMenu}
      >
        <Menu className="icon" aria-hidden="true" />
      </button>

      <div className="kh-topbar__heading">
        <span className="kh-topbar__eyebrow">{roleLabel} dashboard</span>
        <span className="kh-topbar__title">{title}</span>
      </div>

      <span className="kh-topbar__spacer" />

      <Link className="top-home" href="/" aria-label="Back to public site">
        <Globe className="icon" aria-hidden="true" />
        <span>Public site</span>
      </Link>

      <ThemeToggle />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className="kh-topbar__user cursor-pointer rounded-[0.65rem] transition-colors hover:bg-harvest-husk/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-harvest-brand"
            type="button"
            title="Account menu"
          >
            <UserAvatar name={user.name} image={user.image} />
            <span className="kh-topbar__user-meta">
              <strong>{user.name}</strong>
              <span>{roleLabel}</span>
            </span>
            <ChevronDown
              className="icon size-3.5 text-harvest-ink-faint"
              aria-hidden="true"
            />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          id="dashboard-account-menu"
          align="end"
          sideOffset={8}
          className="w-[15rem]"
        >
          <div className="nav-dropdown__head">
            <UserAvatar name={user.name} image={user.image} />
            <div className="min-w-0">
              <strong className="truncate">{user.name}</strong>
              <span className="truncate">{user.email}</span>
            </div>
          </div>
          <DropdownMenuItem asChild>
            <Link href="/dashboard/profile">
              <UserRound className="icon" aria-hidden="true" />
              Profile
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            disabled={logoutPending}
            onSelect={(event) => {
              event.preventDefault();
              void logout();
            }}
          >
            <LogOut className="icon" aria-hidden="true" />
            Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
