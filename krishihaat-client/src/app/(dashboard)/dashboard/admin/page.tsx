import type { Metadata } from "next";
import Link from "next/link";
import { Users } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";

export const metadata: Metadata = { title: "Admin overview" };

export default function AdminOverviewPage() {
  return (
    <>
      <PageHeader
        title="Admin overview"
        subtitle="Platform users, batches and revenue at a glance."
        actions={
          <Link className="btn btn--primary" href="/dashboard/admin/users">
            Manage users
          </Link>
        }
      />
      <section className="dash-card" aria-label="Admin overview">
        <div className="dash-card__body pt-4">
          <EmptyState
            icon={<Users className="icon" aria-hidden="true" />}
            title="No payments yet."
            description="Platform totals, category revenue and the operator review queue will appear here."
            action={
              <Link className="btn btn--outline" href="/dashboard/admin/users">
                Open users
              </Link>
            }
          />
        </div>
      </section>
    </>
  );
}
