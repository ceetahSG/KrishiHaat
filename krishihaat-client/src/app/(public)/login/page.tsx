import type { Metadata } from "next";
import { GuestGuard } from "@/components/auth/GuestGuard";
import { AuthForm } from "@/components/public/AuthForm";

export const metadata: Metadata = { title: "Login" };

export default async function LoginPage({
  searchParams,
}: PageProps<"/login">) {
  const params = await searchParams;
  const redirectParam = typeof params.redirect === "string" ? params.redirect : null;
  return (
    <GuestGuard>
      <AuthForm mode="login" redirectParam={redirectParam} />
    </GuestGuard>
  );
}
