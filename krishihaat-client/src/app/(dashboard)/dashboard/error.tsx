"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/shared/ErrorState";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorState
      title="We couldn't load this dashboard view."
      description="Your session is still active. Try loading the view again, or return to your dashboard overview."
      onRetry={reset}
      homeHref="/dashboard"
      homeLabel="Dashboard overview"
    />
  );
}
