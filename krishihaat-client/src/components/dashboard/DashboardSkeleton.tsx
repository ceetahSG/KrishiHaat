"use client";

import { Skeleton } from "@/components/ui/skeleton";

/**
 * Pending-state shell shown while Better Auth resolves the session cookie
 * (including on hard reload), so signed-in users are never bounced to login.
 * Mirrors the `.dash-viewport > .kh-app` grid so the layout does not jump when
 * the real dashboard mounts.
 */
export function DashboardSkeleton() {
  return (
    <div className="dash-viewport" data-device="desktop">
      <div
        className="kh-app min-h-svh"
        role="status"
        aria-busy="true"
      >
        <span className="sr-only">Loading your dashboard…</span>
        <aside className="kh-side" aria-hidden="true">
          <div className="flex items-center gap-2 px-1 py-1">
            <Skeleton className="size-8 shrink-0 rounded-[10px] bg-[rgba(250,246,238,0.14)]" />
            <div className="grid gap-1.5">
              <Skeleton className="h-4 w-24 bg-[rgba(250,246,238,0.14)]" />
              <Skeleton className="h-2.5 w-14 bg-[rgba(250,246,238,0.1)]" />
            </div>
          </div>
          <div className="mt-3 grid gap-2 px-1">
            <Skeleton className="h-9 w-full bg-[rgba(250,246,238,0.12)]" />
            <Skeleton className="h-3 w-24 bg-[rgba(250,246,238,0.1)]" />
          </div>
          <div className="mt-2 grid gap-1.5">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton
                key={index}
                className="h-9 w-full bg-[rgba(250,246,238,0.1)]"
              />
            ))}
          </div>
          <div className="mt-auto grid gap-2 px-1">
            <Skeleton className="h-16 w-full bg-[rgba(250,246,238,0.08)]" />
          </div>
        </aside>
        <div className="kh-main">
          <div className="kh-topbar" aria-hidden="true">
            <div className="grid gap-1.5">
              <Skeleton className="h-2.5 w-24" />
              <Skeleton className="h-5 w-36" />
            </div>
            <span className="kh-topbar__spacer" />
            <Skeleton className="size-8 rounded-full" />
          </div>
          <div className="kh-content" aria-hidden="true">
            <div className="grid gap-2">
              <Skeleton className="h-8 w-56 max-w-full" />
              <Skeleton className="h-3.5 w-72 max-w-full" />
            </div>
            <div className="stat-grid">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-[5.5rem] rounded-[0.9rem]" />
              ))}
            </div>
            <div className="dash-grid">
              <Skeleton className="h-56 rounded-2xl" />
              <Skeleton className="h-56 rounded-2xl" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Simple centred loading card used outside the dashboard shell. */
export function PageLoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div
      className="container section"
      role="status"
      aria-busy="true"
      aria-label={label}
    >
      <div className="grid max-w-2xl gap-3">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}
