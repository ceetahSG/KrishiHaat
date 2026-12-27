"use client";

import Link from "next/link";
import { RotateCcw, Sprout } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry: () => void;
  retryLabel?: string;
  homeHref?: string;
  homeLabel?: string;
  className?: string;
}

/**
 * Friendly, recoverable error card for route `error.tsx` boundaries. Keeps the
 * retry action first and never exposes raw stack details or error messages.
 */
export function ErrorState({
  title = "The harvest hit a snag.",
  description = "We couldn't load this page. Check your connection and try again.",
  onRetry,
  retryLabel = "Try again",
  homeHref = "/",
  homeLabel = "Back to Home",
  className,
}: ErrorStateProps) {
  return (
    <section
      role="alert"
      aria-labelledby="error-state-title"
      className={cn(
        "mx-auto flex w-full max-w-xl flex-col items-center gap-3 rounded-[20px] border border-harvest-chaff bg-harvest-cotton px-6 py-9 text-center shadow-[var(--shadow-xs)]",
        className,
      )}
    >
      <span
        className="grid size-12 place-items-center rounded-full bg-harvest-danger-bg text-harvest-danger"
        aria-hidden="true"
      >
        <Sprout className="size-5" />
      </span>
      <p className="eyebrow mb-0">Something went wrong</p>
      <h1
        id="error-state-title"
        className="font-display text-[clamp(1.6rem,1.3rem+1.3vw,2.2rem)] leading-[1.08] font-[560] tracking-[-0.02em] text-harvest-forest-deep"
      >
        {title}
      </h1>
      <p className="max-w-md text-sm leading-relaxed text-harvest-ink-soft">
        {description}
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <Button variant="primary" onClick={onRetry}>
          <RotateCcw className="icon" aria-hidden="true" />
          {retryLabel}
        </Button>
        <Link className="btn btn--outline" href={homeHref}>
          {homeLabel}
        </Link>
      </div>
    </section>
  );
}
