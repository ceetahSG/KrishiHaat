import type * as React from "react";
import { EmptyState } from "@/components/shared/EmptyState";

export interface PlaceholderPanelProps {
  label: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

/** Shared dashed empty card used by foundation-stage dashboard route placeholders. */
export function PlaceholderPanel({
  label,
  icon,
  title,
  description,
  action,
}: PlaceholderPanelProps) {
  return (
    <section className="dash-card" aria-label={label}>
      <div className="dash-card__body pt-4">
        <EmptyState
          icon={icon}
          title={title}
          description={description}
          action={action}
        />
      </div>
    </section>
  );
}
