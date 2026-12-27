import type { Metadata } from "next";
import { AdminOverviewClient } from "@/components/dashboard/AdminOverviewClient";

export const metadata: Metadata = { title: "Admin overview" };

export default function AdminOverviewPage() {
  return <AdminOverviewClient />;
}
