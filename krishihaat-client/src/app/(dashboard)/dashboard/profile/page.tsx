import type { Metadata } from "next";
import { UserRound } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <>
      <PageHeader
        title="Profile"
        subtitle="Keep your contact and delivery details up to date."
      />
      <section className="dash-card" aria-label="Profile">
        <div className="dash-card__body pt-4">
          <EmptyState
            icon={<UserRound className="icon" aria-hidden="true" />}
            title="Profile editing is on its way."
            description="Update your name, photo, phone, district, address and farm details from this page."
          />
        </div>
      </section>
    </>
  );
}
