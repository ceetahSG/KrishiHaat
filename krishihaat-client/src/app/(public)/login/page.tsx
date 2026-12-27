import type { Metadata } from "next";
import Link from "next/link";
import { GuestGuard } from "@/components/auth/GuestGuard";

export const metadata: Metadata = { title: "Login" };

export default function LoginPage() {
  return (
    <GuestGuard>
      <section className="section">
        <div className="container">
          <div className="form-card mx-auto max-w-[30rem]">
            <p className="eyebrow">Welcome back</p>
            <h1 className="t-display-sm">Login to KrishiHaat</h1>
            <p className="t-lead t-muted mt-3 text-[0.95rem]">
              Sign in to reserve this season&apos;s harvest and manage your
              orders. Email and Google sign-in connect on this page next.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link className="btn btn--outline" href="/register">
                New here? Register
              </Link>
              <Link className="btn btn--ghost" href="/batches">
                Browse harvests
              </Link>
            </div>
          </div>
        </div>
      </section>
    </GuestGuard>
  );
}
