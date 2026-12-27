import * as React from "react";
import { cn } from "@/lib/utils";

export interface PageHeaderProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  /** Render as h2 when a parent page already owns the h1. */
  as?: "h1" | "h2";
  className?: string;
}

/** Dashboard/public page head: display title, short subtitle and action row. */
export function PageHeader({
  title,
  subtitle,
  actions,
  as: Heading = "h1",
  className,
}: PageHeaderProps) {
  return (
    <div data-slot="page-head" className={cn("page-head", className)}>
      <div className="min-w-0">
        <Heading className="page-head__title">{title}</Heading>
        {subtitle ? <p className="page-head__sub">{subtitle}</p> : null}
      </div>
      {actions ? <div className="page-head__actions">{actions}</div> : null}
    </div>
  );
}
