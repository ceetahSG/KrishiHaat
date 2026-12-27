import type { Metadata } from "next";
import { OperatorOverviewClient } from "@/components/dashboard/OperatorOverviewClient";

export const metadata: Metadata = { title: "Operator overview" };

export default function OperatorOverviewPage() {
  return <OperatorOverviewClient />;
}
