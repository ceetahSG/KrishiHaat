import type { Metadata } from "next";
import { CreditCard } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { PlaceholderPanel } from "@/components/shared/PlaceholderPanel";

export const metadata: Metadata = { title: "Payment history" };

export default function UserPaymentsPage() {
  return (
    <>
      <PageHeader
        title="Payment history"
        subtitle="Every SSLCommerz payment attempt tied to your pre-orders."
      />
      <PlaceholderPanel
        label="Payment history"
        icon={<CreditCard className="icon" aria-hidden="true" />}
        title="No payments yet."
        description="Valid, failed and cancelled payment records will appear here with their transaction IDs and methods."
      />
    </>
  );
}
