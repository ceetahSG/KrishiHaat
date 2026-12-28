"use client";

import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";

/**
 * Toasts keep the dark forest ledger surface in both themes; only Sonner's
 * own theme flag follows the resolved color scheme. Styling lives in globals.css.
 */
function Toaster({ ...props }: ToasterProps) {
  const { resolvedTheme } = useTheme();

  return (
    <Sonner
      theme={resolvedTheme === "light" ? "light" : "dark"}
      position="top-right"
      closeButton
      className="toaster group"
      toastOptions={{
        classNames: {
          toast: "kh-toast",
          title: "kh-toast__title",
          description: "kh-toast__description",
          actionButton: "kh-toast__action",
          cancelButton: "kh-toast__cancel",
          closeButton: "kh-toast__close",
          success: "kh-toast--success",
          error: "kh-toast--error",
          warning: "kh-toast--warning",
          info: "kh-toast--info",
          loading: "kh-toast--loading",
        },
      }}
      style={
        {
          "--normal-bg": "var(--color-forest-deep)",
          "--normal-text": "var(--color-rice)",
          "--normal-border": "var(--border-on-dark)",
          "--border-radius": "var(--radius-md)",
        } as React.CSSProperties
      }
      {...props}
    />
  );
}

export { Toaster };
