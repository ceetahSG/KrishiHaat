import type { Metadata } from "next";
import { ReceiptText } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { PlaceholderPanel } from "@/components/shared/PlaceholderPanel";

export const metadata: Metadata = { title: "Transactions" };

export default function AdminTransactionsPage() {
  return (
    <>
      <PageHeader
        title="Transactions"
        subtitle="Every SSLCommerz attempt across the platform."
      />
      <PlaceholderPanel
        label="Transactions"
        icon={<ReceiptText className="icon" aria-hidden="true" />}
        title="No payments yet."
        description="Valid revenue totals and the full payment ledger will appear here with status filters and pagination."
      />
    </>
  );
}
