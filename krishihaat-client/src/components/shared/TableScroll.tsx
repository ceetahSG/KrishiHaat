"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface TableScrollProps {
  /** Description read by screen readers when the region scrolls. */
  label?: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Horizontal scroll wrapper for tables. Only exposes `role="region"`,
 * `tabIndex={0}` and its accessible label while the table actually overflows,
 * so non-overflowing tables do not add stray tab stops.
 */
export function TableScroll({ label, className, children }: TableScrollProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [overflowing, setOverflowing] = React.useState(false);

  React.useEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }

    const update = () => {
      setOverflowing(element.scrollWidth > element.clientWidth + 1);
    };

    update();

    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(update)
        : null;
    observer?.observe(element);
    const child = element.firstElementChild;
    if (child) {
      observer?.observe(child);
    }
    window.addEventListener("resize", update);

    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <div
      ref={ref}
      data-slot="table-scroll"
      data-overflowing={overflowing ? "true" : undefined}
      className={cn("table-wrap", className)}
      {...(overflowing
        ? { role: "region", tabIndex: 0, "aria-label": label ?? "Scrollable table" }
        : {})}
    >
      {children}
    </div>
  );
}
