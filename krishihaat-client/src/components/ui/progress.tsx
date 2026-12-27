import * as React from "react";
import { cn } from "@/lib/utils";

export interface ProgressProps extends React.ComponentProps<"div"> {
  /** Current value in the same unit as `max`. */
  value?: number | null;
  max?: number;
  tone?: "forest" | "mango" | "warn" | "rose";
  /** Accessible name describing what the meter measures. */
  label?: string;
  /** Render the canonical thin 0.3rem bar. */
  thin?: boolean;
}

/**
 * Stock / progress meter driven by the `--value` custom property from
 * components.css (`.progress`, `.progress__bar`, tone modifiers).
 */
function Progress({
  value = 0,
  max = 100,
  tone = "forest",
  label,
  thin = false,
  className,
  ...props
}: ProgressProps) {
  const safeMax = max > 0 ? max : 100;
  const safeValue = typeof value === "number" && Number.isFinite(value) ? value : 0;
  const clamped = Math.min(Math.max(safeValue, 0), safeMax);
  const percentage = Math.round((clamped / safeMax) * 10000) / 100;

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={clamped}
      data-slot="progress"
      className={cn(
        "progress",
        tone === "mango" && "progress--mango",
        tone === "warn" && "progress--warn",
        tone === "rose" && "progress--rose",
        thin && "progress--thin",
        className,
      )}
      style={{ "--value": `${percentage}%` } as React.CSSProperties}
      {...props}
    >
      <span className="progress__bar" />
    </div>
  );
}

export { Progress };
