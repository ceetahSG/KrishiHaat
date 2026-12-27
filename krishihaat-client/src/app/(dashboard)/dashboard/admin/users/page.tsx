import type { Metadata } from "next";
import { Users } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { PlaceholderPanel } from "@/components/shared/PlaceholderPanel";

export const metadata: Metadata = { title: "Users" };

export default function AdminUsersPage() {
  return (
    <>
      <PageHeader
        title="Manage users"
        subtitle="Review buyers, operators and pending operator verifications."
      />
      <PlaceholderPanel
        label="Users"
        icon={<Users className="icon" aria-hidden="true" />}
        title="No users found."
        description="Buyer and operator accounts will be listed here with role filters and operator verification controls."
      />
    </>
  );
}
