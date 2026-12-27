import type { Metadata } from "next";
import { OperatorBatchDetailClient } from "@/components/dashboard/OperatorBatchDetailClient";

export const metadata: Metadata = { title: "Batch details" };

export default function OperatorBatchDetailPage() {
  return <OperatorBatchDetailClient />;
}
