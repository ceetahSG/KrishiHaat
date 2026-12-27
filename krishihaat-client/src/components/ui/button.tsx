import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle } from "lucide-react";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

const buttonVariants = cva("", {
  variants: {
    variant: {
      default: "btn btn--primary",
      primary: "btn btn--primary",
      forest: "btn btn--forest",
      secondary: "btn btn--secondary",
      outline: "btn btn--outline",
      ghost: "btn btn--ghost",
      destructive: "btn btn--destructive",
      light: "btn btn--light",
      outlineLight: "btn btn--outline-light",
    },
    size: {
      default: "",
      sm: "btn--sm",
      lg: "btn--lg",
      block: "btn--block",
    },
  },
  defaultVariants: {
    variant: "default",
    size: "default",
  },
});

export interface ButtonProps
  extends React.ComponentProps<"button">,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  /** Shows an inline spinner, keeps the label, and blocks double submits. */
  loading?: boolean;
  /** Optional count pill rendered after the label (`.btn__count`). */
  count?: React.ReactNode;
  /** Accessible label while loading (defaults to existing text). */
  loadingText?: string;
}

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  loading = false,
  count,
  loadingText,
  children,
  disabled,
  type,
  ...props
}: ButtonProps) {
  const classes = cn(
    buttonVariants({ variant, size }),
    loading && "is-loading",
    className,
  );

  if (asChild) {
    return (
      <Slot.Root
        data-slot="button"
        data-variant={variant}
        data-size={size}
        className={classes}
        {...props}
      >
        {children}
      </Slot.Root>
    );
  }

  return (
    <button
      data-slot="button"
      data-variant={variant}
      data-size={size}
      type={type ?? "button"}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <LoaderCircle
          className="icon animate-spin"
          aria-hidden="true"
          focusable="false"
        />
      ) : null}
      {loading && loadingText ? (
        <span className="sr-only">{loadingText}</span>
      ) : null}
      {children}
      {count !== undefined && count !== null ? (
        <span className="btn__count">{count}</span>
      ) : null}
    </button>
  );
}

export interface IconButtonProps extends React.ComponentProps<"button"> {
  /** Adds the chaff border + cotton fill (`.icon-btn--bordered`). */
  bordered?: boolean;
  /** Required accessible name for an icon-only control. */
  label: string;
}

/** 40px square icon-only control (menu toggles, close buttons, bell). */
function IconButton({
  bordered = false,
  label,
  className,
  children,
  type,
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type ?? "button"}
      aria-label={label}
      title={label}
      data-slot="icon-button"
      className={cn("icon-btn", bordered && "icon-btn--bordered", className)}
      {...props}
    >
      {children}
    </button>
  );
}

export { Button, IconButton, buttonVariants };
