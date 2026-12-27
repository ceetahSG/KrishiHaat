import { Skeleton } from "@/components/ui/skeleton";

export interface PageLoadingStateProps {
  label?: string;
  className?: string;
}

/** Simple centred skeleton used while a page-level guard resolves. */
export function PageLoadingState({
  label = "Loading…",
  className = "container section",
}: PageLoadingStateProps) {
  return (
    <div
      className={className}
      role="status"
      aria-busy="true"
      aria-label={label}
    >
      <div className="grid max-w-2xl gap-3" aria-hidden="true">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}

/** Route-level skeleton for public pages: hero copy, visual and card grid. */
export function PublicLoadingSkeleton() {
  return (
    <div className="container section" role="status" aria-busy="true">
      <span className="sr-only">Loading page…</span>
      <div
        className="grid gap-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:items-center"
        aria-hidden="true"
      >
        <div className="grid gap-3.5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-12 w-full max-w-xl" />
          <Skeleton className="h-12 w-4/5 max-w-lg" />
          <Skeleton className="mt-2 h-4 w-full max-w-lg" />
          <Skeleton className="h-4 w-3/4 max-w-md" />
          <div className="mt-3 flex flex-wrap gap-3">
            <Skeleton className="h-11 w-36 rounded-xl" />
            <Skeleton className="h-11 w-32 rounded-xl" />
          </div>
        </div>
        <Skeleton className="aspect-[4/5] w-full max-w-md justify-self-end rounded-3xl max-lg:max-w-sm" />
      </div>
      <div
        className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        aria-hidden="true"
      >
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="grid gap-3 rounded-2xl border border-harvest-chaff bg-harvest-cotton p-3"
          >
            <Skeleton className="aspect-[4/3] w-full rounded-xl" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Route-level skeleton shown inside `.kh-content` while dashboard data loads. */
export function DashboardContentSkeleton() {
  return (
    <div className="grid gap-4" role="status" aria-busy="true">
      <span className="sr-only">Loading dashboard…</span>
      <div className="grid gap-2" aria-hidden="true">
        <Skeleton className="h-8 w-56 max-w-full" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <div className="stat-grid" aria-hidden="true">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-[5.5rem] rounded-2xl" />
        ))}
      </div>
      <div className="dash-grid" aria-hidden="true">
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    </div>
  );
}
