"use client";

import * as React from "react";
import { toast } from "sonner";
import { useDashboardUser } from "@/components/dashboard/DashboardUserContext";
import { FormField, getFieldAria } from "@/components/shared/FormField";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Button } from "@/components/ui/button";
import { updateUser, useSession } from "@/lib/auth-client";
import { ROLE_LABELS } from "@/lib/constants";
import { DISTRICTS_ALPHABETICAL } from "@/lib/districts";
import { updateProfileSchema } from "@/lib/validators";
import type { UserSafe } from "@/types";

export function ProfileClient() {
  const { user, refreshUser } = useDashboardUser();
  return <ProfileForm key={user.updatedAt} user={user} refreshUser={refreshUser} />;
}

function ProfileForm({
  user,
  refreshUser,
}: {
  user: UserSafe;
  refreshUser: () => Promise<void>;
}) {
  const { refetch: refetchSession } = useSession();

  const [name, setName] = React.useState(user.name);
  const [image, setImage] = React.useState(user.image ?? "");
  const [phone, setPhone] = React.useState(user.phone ?? "");
  const [district, setDistrict] = React.useState<string>(user.district ?? "");
  const [address, setAddress] = React.useState(user.address ?? "");
  const [farmName, setFarmName] = React.useState(user.farmName ?? "");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [pending, setPending] = React.useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const parsed = updateProfileSchema.safeParse({
      name,
      image,
      phone,
      district,
      address,
      farmName: user.role === "operator" ? farmName : "",
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setErrors(nextErrors);
      return;
    }

    if (user.role === "operator" && parsed.data.farmName.trim().length === 0) {
      setErrors({ farmName: "Farm name is required for operator accounts" });
      return;
    }

    setErrors({});
    setPending(true);

    try {
      const result = await updateUser({
        name: parsed.data.name,
        image: parsed.data.image || undefined,
        phone: parsed.data.phone || undefined,
        district: parsed.data.district || undefined,
        address: parsed.data.address || undefined,
        ...(user.role === "operator"
          ? { farmName: parsed.data.farmName }
          : {}),
      });

      if (result?.error) {
        toast.error(result.error.message ?? "Could not update your profile.");
        return;
      }

      await Promise.all([refreshUser(), refetchSession()]);
      toast.success("Profile updated");
    } catch {
      toast.error("Could not update your profile.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Profile"
        subtitle="Keep your contact and delivery details up to date."
      />

      <section className="dash-card" aria-label="Profile settings">
        <div className="dash-card__head">
          <div className="flex items-center gap-3">
            <UserAvatar name={name || user.name} image={image || user.image} size="lg" />
            <div>
              <h2 className="dash-card__title">{user.name}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="dash-role-tag">{ROLE_LABELS[user.role]}</span>
                {user.role === "operator" ? (
                  <StatusBadge
                    tone={user.isVerified ? "success" : "warn"}
                    label={user.isVerified ? "Verified operator" : "Verification pending"}
                  />
                ) : null}
              </div>
            </div>
          </div>
        </div>

        <div className="dash-card__body pt-4">
          <form className="form-grid max-w-3xl" onSubmit={(e) => void handleSubmit(e)} noValidate>
            <FormField id="profile-email" label="Email">
              <input
                id="profile-email"
                className="input"
                type="email"
                value={user.email}
                readOnly
                aria-readonly="true"
              />
            </FormField>

            <FormField id="profile-role" label="Account role">
              <input
                id="profile-role"
                className="input"
                value={ROLE_LABELS[user.role]}
                readOnly
                aria-readonly="true"
              />
            </FormField>

            <FormField id="profile-name" label="Full name" error={errors.name}>
              <input
                id="profile-name"
                className="input"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.currentTarget.value)}
                {...getFieldAria("profile-name", { error: errors.name })}
              />
            </FormField>

            <FormField
              id="profile-photo"
              label="Photo URL"
              optional
              error={errors.image}
              hint="Paste an https:// image link for your avatar."
            >
              <input
                id="profile-photo"
                className="input"
                type="url"
                placeholder="https://..."
                value={image}
                onChange={(e) => setImage(e.currentTarget.value)}
                {...getFieldAria("profile-photo", {
                  hint: true,
                  error: errors.image,
                })}
              />
            </FormField>

            <FormField
              id="profile-phone"
              label="Phone"
              optional
              error={errors.phone}
              hint="Bangladesh mobile number, e.g. 01712345678."
            >
              <input
                id="profile-phone"
                className="input"
                type="tel"
                autoComplete="tel"
                placeholder="01712345678"
                value={phone}
                onChange={(e) => setPhone(e.currentTarget.value)}
                {...getFieldAria("profile-phone", {
                  hint: true,
                  error: errors.phone,
                })}
              />
            </FormField>

            <FormField id="profile-district" label="District" optional error={errors.district}>
              <select
                id="profile-district"
                className="select"
                value={district}
                onChange={(e) => setDistrict(e.currentTarget.value)}
                {...getFieldAria("profile-district", { error: errors.district })}
              >
                <option value="">Choose a district</option>
                {DISTRICTS_ALPHABETICAL.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </FormField>

            {user.role === "operator" ? (
              <FormField
                id="profile-farm"
                label="Farm or orchard name"
                error={errors.farmName}
                className="field--full"
              >
                <input
                  id="profile-farm"
                  className="input"
                  type="text"
                  value={farmName}
                  onChange={(e) => setFarmName(e.currentTarget.value)}
                  {...getFieldAria("profile-farm", { error: errors.farmName })}
                />
              </FormField>
            ) : null}

            <FormField
              id="profile-address"
              label="Delivery / farm address"
              optional
              error={errors.address}
              className="field--full"
            >
              <textarea
                id="profile-address"
                className="textarea"
                rows={3}
                autoComplete="street-address"
                value={address}
                onChange={(e) => setAddress(e.currentTarget.value)}
                {...getFieldAria("profile-address", { error: errors.address })}
              />
            </FormField>

            <div className="field--full flex justify-end pt-2">
              <Button
                type="submit"
                variant="primary"
                loading={pending}
                loadingText="Saving changes…"
              >
                Save changes
              </Button>
            </div>
          </form>
        </div>
      </section>
    </>
  );
}
