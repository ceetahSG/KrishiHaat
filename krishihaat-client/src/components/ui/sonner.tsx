"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";

/**
 * The Harvest Ledger is a light-only system, so the toaster is pinned to light
 * tokens rather than coupled to next-themes. Styling lives in globals.css.
 */
function Toaster({ ...props }: ToasterProps) {
  return (
    <Sonner
      theme="light"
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
          "--normal-border": "rgba(250, 246, 238, 0.14)",
          "--border-radius": "var(--radius-md)",
        } as React.CSSProperties
      }
      {...props}
    />
  );
}

export { Toaster };
