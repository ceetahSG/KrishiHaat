import Link from "next/link";
import { LockKeyhole } from "lucide-react";

export interface ForbiddenStateProps {
  /** Link to the signed-in user's own dashboard. */
  dashboardHref?: string | null;
  dashboardLabel?: string;
  description?: string;
  className?: string;
}

/** 403 blueprint (DESIGN_SYSTEM §6.7): centred lock card, no leaked data. */
export function ForbiddenState({
  dashboardHref = "/dashboard",
  dashboardLabel = "Go to my dashboard",
  description = "This area is reserved for a different account role. You can continue from your own dashboard.",
  className,
}: ForbiddenStateProps) {
  return (
    <section
      aria-labelledby="forbidden-title"
      className={
        className ??
        "mx-auto flex w-full max-w-xl flex-col items-center gap-3.5 rounded-[20px] border border-harvest-chaff bg-harvest-cotton px-6 py-10 text-center shadow-[var(--shadow-xs)]"
      }
    >
      <span
        className="grid size-14 place-items-center rounded-full bg-harvest-clay-wash text-harvest-clay-ink"
        aria-hidden="true"
      >
        <LockKeyhole className="size-6" />
      </span>
      <p className="eyebrow mb-0">403 · Forbidden</p>
      <h1
        id="forbidden-title"
        className="font-display text-[clamp(1.8rem,1.4rem+1.4vw,2.4rem)] leading-[1.08] font-[560] tracking-[-0.02em] text-harvest-forest-deep"
      >
        You don&apos;t have access to this page.
      </h1>
      <p className="max-w-md text-sm leading-relaxed text-harvest-ink-soft">
        {description}
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        {dashboardHref ? (
          <Link className="btn btn--primary" href={dashboardHref}>
            {dashboardLabel}
          </Link>
        ) : null}
        <Link className="btn btn--outline" href="/">
          Back to Home
        </Link>
      </div>
    </section>
  );
}
