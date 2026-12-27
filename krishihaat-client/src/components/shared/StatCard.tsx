import * as React from "react";
import { cn } from "@/lib/utils";

export interface StatCardProps {
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  tone?: "forest" | "mango" | "clay" | "info";
  meta?: React.ReactNode;
  className?: string;
}

/**
 * Dashboard metric tile (`.stat-card`). Pass a preformatted value; for taka
 * amounts use `<span className="currency">৳</span>{formatMoneyValue(n)}`.
 */
export function StatCard({
  label,
  value,
  icon,
  tone = "forest",
  meta,
  className,
}: StatCardProps) {
  return (
    <article data-slot="stat-card" className={cn("stat-card", className)}>
      <div className="stat-card__top">
        <span className="stat-card__label">{label}</span>
        {icon ? (
          <span
            className={cn(
              "stat-card__icon",
              tone !== "forest" && `stat-card__icon--${tone}`,
            )}
            aria-hidden="true"
          >
            {icon}
          </span>
        ) : null}
      </div>
      <div className="stat-card__value">{value}</div>
      {meta ? <div className="stat-card__meta">{meta}</div> : null}
    </article>
  );
}
