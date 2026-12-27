import type { Metadata } from "next";
import Link from "next/link";
import { GuestGuard } from "@/components/auth/GuestGuard";

export const metadata: Metadata = { title: "Register" };

export default function RegisterPage() {
  return (
    <GuestGuard>
      <section className="section">
        <div className="container">
          <div className="form-card mx-auto max-w-[30rem]">
            <p className="eyebrow">Join the harvest</p>
            <h1 className="t-display-sm">Create your KrishiHaat account</h1>
            <p className="t-lead t-muted mt-3 text-[0.95rem]">
              Buyers reserve harvest batches in kilograms; operator accounts
              list their farm&apos;s crops for pre-order. Registration connects
              on this page next.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link className="btn btn--outline" href="/login">
                Already registered? Login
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
