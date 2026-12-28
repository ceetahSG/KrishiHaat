import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PaginationProps {
  page: number;
  totalPages: number;
  /** Builds the URL (with all preserved filters) for a target page. */
  getPageHref: (page: number) => string;
  className?: string;
  /** Optional summary text e.g. "Showing 1–9 of 24". */
  summary?: React.ReactNode;
}

type PageToken = number | "ellipsis-start" | "ellipsis-end";

export function getPaginationTokens(page: number, totalPages: number): PageToken[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  const tokens: PageToken[] = [1];
  const windowStart = Math.max(2, page - 1);
  const windowEnd = Math.min(totalPages - 1, page + 1);

  if (windowStart > 2) {
    tokens.push("ellipsis-start");
  }
  for (let current = windowStart; current <= windowEnd; current += 1) {
    tokens.push(current);
  }
  if (windowEnd < totalPages - 1) {
    tokens.push("ellipsis-end");
  }
  tokens.push(totalPages);
  return tokens;
}

const itemBase =
  "inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-[9px] border px-2.5 text-[0.78rem] font-semibold transition-colors";
const itemIdle =
  "border-harvest-chaff bg-harvest-cotton text-harvest-brand hover:border-harvest-brand-border hover:bg-harvest-forest-wash";
const itemDisabled =
  "pointer-events-none border-harvest-chaff-soft bg-harvest-husk/60 text-harvest-ink-faint opacity-60";

/**
 * Server-compatible pagination controls: Previous/Next plus page numbers with
 * ellipses. Disabled controls render as inert spans at range ends.
 */
export function Pagination({
  page,
  totalPages,
  getPageHref,
  className,
  summary,
}: PaginationProps) {
  const safeTotal = Math.max(1, totalPages);
  const current = Math.min(Math.max(1, page), safeTotal);
  const tokens = getPaginationTokens(current, safeTotal);
  const hasPrev = current > 1;
  const hasNext = current < safeTotal;

  return (
    <nav
      aria-label="Pagination"
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 pt-1",
        className,
      )}
    >
      {summary ? (
        <p className="text-xs text-harvest-ink-faint">{summary}</p>
      ) : (
        <span className="sr-only">
          Page {current} of {safeTotal}
        </span>
      )}
      <div className="flex flex-wrap items-center gap-1.5">
        {hasPrev ? (
          <Link
            href={getPageHref(current - 1)}
            className={cn(itemBase, itemIdle)}
            aria-label="Previous page"
            rel="prev"
          >
            <ChevronLeft className="icon icon--sm" aria-hidden="true" />
            <span className="hidden sm:inline">Previous</span>
          </Link>
        ) : (
          <span
            className={cn(itemBase, itemDisabled)}
            aria-disabled="true"
            aria-label="Previous page"
          >
            <ChevronLeft className="icon icon--sm" aria-hidden="true" />
            <span className="hidden sm:inline">Previous</span>
          </span>
        )}

        <div className="flex items-center gap-1">
          {tokens.map((token) =>
            typeof token === "number" ? (
              token === current ? (
                <span
                  key={token}
                  aria-current="page"
                  className={cn(
                    itemBase,
                    "border-harvest-brand-surface bg-harvest-brand-surface text-harvest-rice",
                  )}
                >
                  {token}
                </span>
              ) : (
                <Link
                  key={token}
                  href={getPageHref(token)}
                  aria-label={`Page ${token}`}
                  className={cn(itemBase, itemIdle)}
                >
                  {token}
                </Link>
              )
            ) : (
              <span
                key={token}
                aria-hidden="true"
                className="px-1 text-sm text-harvest-ink-faint"
              >
                …
              </span>
            ),
          )}
        </div>

        {hasNext ? (
          <Link
            href={getPageHref(current + 1)}
            className={cn(itemBase, itemIdle)}
            aria-label="Next page"
            rel="next"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="icon icon--sm" aria-hidden="true" />
          </Link>
        ) : (
          <span
            className={cn(itemBase, itemDisabled)}
            aria-disabled="true"
            aria-label="Next page"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="icon icon--sm" aria-hidden="true" />
          </span>
        )}
      </div>
    </nav>
  );
}
