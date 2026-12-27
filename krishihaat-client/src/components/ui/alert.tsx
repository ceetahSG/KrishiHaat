import * as React from "react";
import {
  CircleAlert,
  CircleCheck,
  Info,
  TriangleAlert,
  Undo2,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type AlertTone =
  | "info"
  | "warn"
  | "success"
  | "danger"
  | "refund"
  | "neutral";

const toneIcons: Record<
  AlertTone,
  React.ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" }>
> = {
  info: Info,
  warn: TriangleAlert,
  success: CircleCheck,
  danger: CircleAlert,
  refund: Undo2,
  neutral: Info,
};

export interface AlertProps extends Omit<React.ComponentProps<"div">, "title"> {
  tone?: AlertTone;
  title?: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  /** Hide the leading tone icon for compact inline use. */
  hideIcon?: boolean;
}

/**
 * Inline alert using the canonical `.alert` tones from components.css.
 * Defaults to `role="alert"`; pass `role="status"` for persistent banners.
 */
function Alert({
  tone = "info",
  title,
  icon,
  action,
  hideIcon = false,
  className,
  children,
  ...props
}: AlertProps) {
  const Icon = toneIcons[tone];
  return (
    <div
      role="alert"
      data-slot="alert"
      data-tone={tone}
      className={cn("alert", tone !== "info" && `alert--${tone}`, className)}
      {...props}
    >
      {hideIcon ? null : (
        <>
          {icon ?? <Icon className="icon" aria-hidden="true" />}
        </>
      )}
      <div className="alert__body">
        {title ? <span className="alert__title">{title}</span> : null}
        {children ? <div className="text-sm leading-relaxed opacity-95">{children}</div> : null}
        {action ? <div className="mt-2">{action}</div> : null}
      </div>
    </div>
  );
}

function AlertTitle({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="alert-title" className={cn("alert__title", className)} {...props} />;
}

function AlertDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn("text-sm leading-relaxed opacity-95", className)}
      {...props}
    />
  );
}

function AlertAction({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="alert-action" className={cn("mt-2", className)} {...props} />;
}

export { Alert, AlertAction, AlertDescription, AlertTitle };
