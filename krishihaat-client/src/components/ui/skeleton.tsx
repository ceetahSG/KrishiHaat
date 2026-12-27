import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Husk skeleton block with a restrained pulse; static under reduced motion.
 * Sizes come from utility classes at the call site.
 */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn(
        "animate-pulse rounded-[10px] bg-harvest-husk motion-reduce:animate-none",
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };
