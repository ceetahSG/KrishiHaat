import type { Metadata } from "next";
import Link from "next/link";
import { Package } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { PlaceholderPanel } from "@/components/shared/PlaceholderPanel";

export const metadata: Metadata = { title: "My orders" };

export default function UserOrdersPage() {
  return (
    <>
      <PageHeader
        title="My orders"
        subtitle="Track your reserved harvests and their delivery status."
        actions={
          <Link className="btn btn--primary" href="/batches">
            Browse harvests
          </Link>
        }
      />
      <PlaceholderPanel
        label="My orders"
        icon={<Package className="icon" aria-hidden="true" />}
        title="No orders yet."
        description="When you pre-order a harvest batch, it will appear here with its order and payment badges."
        action={
          <Link className="btn btn--outline" href="/batches">
            Browse harvests
          </Link>
        }
      />
    </>
  );
}
