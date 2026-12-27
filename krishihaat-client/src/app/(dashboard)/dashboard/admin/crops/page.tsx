import type { Metadata } from "next";
import { AdminCropsClient } from "@/components/dashboard/AdminCropsClient";

export const metadata: Metadata = { title: "Crop catalog" };

export default function AdminCropsPage() {
  return <AdminCropsClient />;
}
