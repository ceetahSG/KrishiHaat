import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectProps extends React.ComponentProps<"select"> {
  wrapperClassName?: string;
}

/**
 * Native `<select>` styled as a Harvest Ledger select with a custom chevron.
 * Native controls stay fully keyboard and screen-reader friendly on mobile.
 */
function Select({
  className,
  wrapperClassName,
  children,
  ...props
}: SelectProps) {
  return (
    <div data-slot="select" className={cn("select-wrap", wrapperClassName)}>
      <select className={cn("select", className)} {...props}>
        {children}
      </select>
      <ChevronDown className="icon" aria-hidden="true" focusable="false" />
    </div>
  );
}

export { Select };
