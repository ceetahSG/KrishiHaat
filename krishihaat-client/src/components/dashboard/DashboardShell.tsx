"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { Clock } from "lucide-react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { FreshUserGate } from "@/components/auth/FreshUserGate";
import { RouteChangeFocus } from "@/components/shared/RouteChangeFocus";
import { cn } from "@/lib/utils";
import type { UserSafe } from "@/types";
import { DashboardSidebar } from "./DashboardSidebar";
import { DashboardSkeleton } from "./DashboardSkeleton";
import { DashboardTopbar } from "./DashboardTopbar";
import { DashboardUserProvider } from "./DashboardUserContext";

const SIDEBAR_ID = "dashboard-sidebar";
/** Mirrors `@container dash (max-width: 620px)` in dashboard.css. */
const COMPACT_BREAKPOINT = 620;

function VerificationBanner({
  refreshUser,
}: {
  refreshUser: () => Promise<void>;
}) {
  const [pending, setPending] = React.useState(false);

  async function handleRefresh() {
    if (pending) {
      return;
    }
    setPending(true);
    try {
      await refreshUser();
    } catch {
      // FreshUserGate already surfaced the failure with a toast.
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="alert alert--warn verify-banner" role="status">
      <Clock className="icon" aria-hidden="true" />
      <div className="alert__body">
        <strong className="alert__title">Verification pending</strong>
        <p>
          Your account is waiting for admin verification. You can create batches
          after you are verified.
        </p>
        <button
          type="button"
          className="text-link cursor-pointer disabled:pointer-events-none disabled:opacity-60"
          disabled={pending}
          aria-busy={pending || undefined}
          onClick={() => void handleRefresh()}
        >
          {pending ? "Checking status…" : "Refresh verification status"}
        </button>
      </div>
    </div>
  );
}

/**
 * Tracks the actual `.dash-viewport` width so the off-canvas drawer can be
 * marked `inert` while closed on compact layouts, matching the CSS container
 * query breakpoint exactly.
 */
function useCompactViewport(ref: React.RefObject<HTMLDivElement | null>) {
  const [compact, setCompact] = React.useState(false);

  React.useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? element.clientWidth;
      setCompact(width <= COMPACT_BREAKPOINT);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return compact;
}

function DashboardChrome({
  user,
  refreshUser,
  children,
}: {
  user: UserSafe;
  refreshUser: () => Promise<void>;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const viewportRef = React.useRef<HTMLDivElement>(null);
  const sidebarRef = React.useRef<HTMLElement>(null);
  const menuButtonRef = React.useRef<HTMLButtonElement>(null);

  const [collapsed, setCollapsed] = React.useState(false);
  const [menuOpenPath, setMenuOpenPath] = React.useState<string | null>(null);
  const menuOpen = menuOpenPath === pathname;
  const isCompact = useCompactViewport(viewportRef);
  const verified = user.role !== "operator" || user.isVerified;

  React.useEffect(() => {
    if (!menuOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenuOpenPath(null);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  // Move focus into the drawer when it opens on compact layouts.
  React.useEffect(() => {
    if (!menuOpen || !isCompact) {
      return;
    }
    sidebarRef.current
      ?.querySelector<HTMLElement>(".kh-side__nav a, .kh-side__nav button")
      ?.focus();
  }, [menuOpen, isCompact]);

  function closeMenu() {
    setMenuOpenPath(null);
    menuButtonRef.current?.focus();
  }

  function handleNavigate() {
    setMenuOpenPath(null);
  }

  function handleOpenMenu() {
    // Ensure labels are visible in the mobile drawer even if the desktop
    // sidebar had been collapsed before resizing.
    setCollapsed(false);
    setMenuOpenPath(pathname);
  }

  return (
    <div
      ref={viewportRef}
      className="dash-viewport"
      data-device="desktop"
    >
      <div
        className={cn(
          "kh-app min-h-svh",
          collapsed && "is-collapsed",
          menuOpen && "is-menu-open",
        )}
        data-verified={verified ? "true" : "false"}
      >
        <button
          className="dash-scrim"
          type="button"
          aria-label="Close dashboard menu"
          aria-hidden={!menuOpen || undefined}
          tabIndex={-1}
          onClick={closeMenu}
        />

        <DashboardSidebar
          id={SIDEBAR_ID}
          user={user}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((value) => !value)}
          onNavigate={handleNavigate}
          asideRef={sidebarRef}
          inert={isCompact && !menuOpen}
        />

        <div className="kh-main">
          <DashboardTopbar
            user={user}
            menuOpen={menuOpen}
            onOpenMenu={handleOpenMenu}
            menuButtonRef={menuButtonRef}
          />
          <main id="main" tabIndex={-1} className="kh-content">
            <RouteChangeFocus />
            {verified ? null : (
              <VerificationBanner refreshUser={refreshUser} />
            )}
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

/**
 * Shared dashboard frame for every `/dashboard/**` route: waits for the Better
 * Auth session (skeleton while pending), loads the fresh `/api/users/me`
 * record, then renders the role-derived sidebar, topbar and content region.
 */
export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard skeleton={<DashboardSkeleton />}>
      <FreshUserGate skeleton={<DashboardSkeleton />}>
        {(user, refreshUser) => (
          <DashboardUserProvider value={{ user, refreshUser }}>
            <DashboardChrome user={user} refreshUser={refreshUser}>
              {children}
            </DashboardChrome>
          </DashboardUserProvider>
        )}
      </FreshUserGate>
    </AuthGuard>
  );
}
