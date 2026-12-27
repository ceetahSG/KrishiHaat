import type { Metadata } from "next";
import { GuestGuard } from "@/components/auth/GuestGuard";
import { AuthForm } from "@/components/public/AuthForm";

export const metadata: Metadata = { title: "Register" };

export default async function RegisterPage({
  searchParams,
}: PageProps<"/register">) {
  const params = await searchParams;
  const redirectParam = typeof params.redirect === "string" ? params.redirect : null;
  const initialRole = params.role === "operator" ? "operator" : "user";
  return (
    <GuestGuard>
      <AuthForm
        mode="register"
        redirectParam={redirectParam}
        initialRole={initialRole}
      />
    </GuestGuard>
  );
}
