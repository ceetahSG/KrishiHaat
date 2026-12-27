import type { Metadata } from "next";
import { UserOverviewClient } from "@/components/dashboard/UserOverviewClient";

export const metadata: Metadata = { title: "Buyer overview" };

export default function BuyerOverviewPage() {
  return <UserOverviewClient />;
}
