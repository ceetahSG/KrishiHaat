"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Brand } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { DISTRICTS_ALPHABETICAL } from "@/lib/districts";
import {
  buildPostAuthCallbackUrl,
  resolvePostAuthPath,
} from "@/lib/format";
import {
  loginSchema,
  PASSWORD_POLICY_MESSAGE,
  registerSchema,
} from "@/lib/validators";

type AuthMode = "login" | "register";
type AccountRole = "user" | "operator";

export function AuthForm({
  mode,
  redirectParam,
  initialRole,
}: {
  mode: AuthMode;
  redirectParam?: string | null;
  initialRole?: AccountRole;
}) {
  const router = useRouter();
  const isRegister = mode === "register";
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [district, setDistrict] = React.useState("");
  const [farmName, setFarmName] = React.useState("");
  const [role, setRole] = React.useState<AccountRole>(initialRole ?? "user");
  const [pending, setPending] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [formError, setFormError] = React.useState("");

  const callbackURL =
    typeof window === "undefined"
      ? undefined
      : buildPostAuthCallbackUrl(window.location.origin, redirectParam, null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const parsed = isRegister
      ? registerSchema.safeParse({ name, email, password, phone, district, role, farmName })
      : loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]?.toString();
        if (key) fieldErrors[key] = issue.message;
      }
      setErrors(fieldErrors);
      setFormError("");
      return;
    }

    setPending(true);
    setErrors({});
    setFormError("");
    try {
      const result = isRegister
        ? await authClient.signUp.email({
            name,
            email,
            password,
            phone,
            district,
            role,
            ...(role === "operator" ? { farmName } : {}),
            ...(callbackURL ? { callbackURL } : {}),
          })
        : await authClient.signIn.email({
            email,
            password,
            ...(callbackURL ? { callbackURL } : {}),
          });

      if (result.error) {
        const message = result.error.message || "We couldn't complete sign in.";
        setFormError(message);
        toast.error(isRegister ? "Account could not be created" : "Login failed", {
          description: message,
        });
        return;
      }

      const sessionResult = await authClient.getSession();
      const accountRole = sessionResult.data?.user.role;
      const destination = resolvePostAuthPath(redirectParam, accountRole);
      toast.success(isRegister ? "Account created" : "Welcome back", {
        description: isRegister ? "Your account is ready." : "You are signed in.",
      });
      router.replace(destination);
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "We couldn't reach the account service. Please try again.";
      setFormError(message);
      toast.error("Account service unavailable", { description: message });
    } finally {
      setPending(false);
    }
  }

  async function continueWithGoogle() {
    if (pending) return;
    setPending(true);
    setFormError("");
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        ...(callbackURL ? { callbackURL } : {}),
      });
      if (result.error) {
        setFormError(result.error.message || "Google sign-in could not be started.");
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Google sign-in could not be started.";
      setFormError(message);
      toast.error("Google sign-in unavailable", { description: message });
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="auth-page section">
      <div className="container">
        <div className="auth-layout">
          <aside className="auth-story">
            <Brand href="/" light />
            <div className="auth-story__copy">
              <p className="eyebrow eyebrow--light">The harvest ledger</p>
              <h1>{isRegister ? "Make room at the table." : "Good to have you back."}</h1>
              <p>
                {isRegister
                  ? "Buyers reserve by the kilogram. Growers plan a harvest with a real order behind it."
                  : "Your next harvest, order or farm listing is a sign-in away."}
              </p>
            </div>
            <div className="auth-story__docket" aria-hidden="true">
              <span><Check /> Harvest date shown</span>
              <span><Check /> Grower named</span>
              <span><ShieldCheck /> Secure payment</span>
            </div>
          </aside>

          <div className="auth-card">
            <p className="eyebrow">{isRegister ? "Join KrishiHaat" : "Welcome back"}</p>
            <h2 className="t-h2">{isRegister ? "Create your account" : "Login to KrishiHaat"}</h2>
            <p className="auth-card__intro">
              {isRegister
                ? "Choose how you will take part in the harvest."
                : "Sign in to continue to your harvests and orders."}
            </p>

            {formError ? (
              <div className="alert alert--danger" role="alert" aria-live="assertive">
                <div className="alert__body">
                  <strong className="alert__title">{isRegister ? "Registration could not continue." : "Login could not continue."}</strong>
                  <p>{formError}</p>
                </div>
              </div>
            ) : null}

            <form className="auth-form" onSubmit={(event) => void submit(event)} noValidate>
              {isRegister ? (
                <>
                  <AuthField id="auth-name" label="Full name" error={errors.name}>
                    <input className="input" id="auth-name" autoComplete="name" value={name} aria-invalid={Boolean(errors.name)} onChange={(event) => setName(event.currentTarget.value)} />
                  </AuthField>
                  <AuthField id="auth-phone" label="Phone" error={errors.phone} hint="Bangladesh mobile number, for delivery updates.">
                    <input className="input" id="auth-phone" type="tel" autoComplete="tel" value={phone} aria-invalid={Boolean(errors.phone)} onChange={(event) => setPhone(event.currentTarget.value)} />
                  </AuthField>
                  <AuthField id="auth-district" label="District" error={errors.district}>
                    <select className="select" id="auth-district" autoComplete="address-level1" value={district} aria-invalid={Boolean(errors.district)} onChange={(event) => setDistrict(event.currentTarget.value)}>
                      <option value="">Choose your district</option>
                      {DISTRICTS_ALPHABETICAL.map((name) => <option key={name}>{name}</option>)}
                    </select>
                  </AuthField>
                  <fieldset className="auth-role">
                    <legend className="field__label">Account type</legend>
                    <div className="auth-role__options">
                      <label className={`auth-role__option${role === "user" ? " is-selected" : ""}`}>
                        <input type="radio" name="role" value="user" checked={role === "user"} onChange={() => setRole("user")} />
                        <span><strong>Buyer</strong><small>Reserve a share of a harvest.</small></span>
                      </label>
                      <label className={`auth-role__option${role === "operator" ? " is-selected" : ""}`}>
                        <input type="radio" name="role" value="operator" checked={role === "operator"} onChange={() => setRole("operator")} />
                        <span><strong>Grower</strong><small>List a farm or group harvest.</small></span>
                      </label>
                    </div>
                  </fieldset>
                  {role === "operator" ? (
                    <AuthField id="auth-farm-name" label="Farm or group name" error={errors.farmName}>
                      <input className="input" id="auth-farm-name" autoComplete="organization" value={farmName} aria-invalid={Boolean(errors.farmName)} onChange={(event) => setFarmName(event.currentTarget.value)} />
                    </AuthField>
                  ) : null}
                </>
              ) : null}
              <AuthField id="auth-email" label="Email" error={errors.email}>
                <input className="input" id="auth-email" type="email" autoComplete="email" value={email} aria-invalid={Boolean(errors.email)} onChange={(event) => setEmail(event.currentTarget.value)} />
              </AuthField>
              <AuthField
                id="auth-password"
                label="Password"
                error={errors.password}
                hint={isRegister ? PASSWORD_POLICY_MESSAGE : undefined}
              >
                <input className="input" id="auth-password" type="password" autoComplete={isRegister ? "new-password" : "current-password"} value={password} aria-invalid={Boolean(errors.password)} onChange={(event) => setPassword(event.currentTarget.value)} />
              </AuthField>

              <Button type="submit" variant="primary" size="lg" className="btn--block" loading={pending} loadingText={isRegister ? "Creating account…" : "Signing in…"}>
                {isRegister ? "Create account" : "Login"}
                <ArrowRight className="icon" aria-hidden="true" />
              </Button>
            </form>

            {!isRegister || role === "user" ? (
              <>
                <div className="auth-divider"><span>or</span></div>
                <Button type="button" variant="outline" size="lg" className="btn--block auth-google" disabled={pending} onClick={() => void continueWithGoogle()}>
                  <span className="auth-google__mark" aria-hidden="true">G</span>
                  Continue with Google
                </Button>
              </>
            ) : (
              <p className="form-note">Grower accounts use email and password so your account type and farm details are saved.</p>
            )}
            <p className="auth-switch">
              {isRegister ? "Already have an account?" : "New to KrishiHaat?"}{" "}
              <Link href={isRegister ? `/login${redirectParam ? `?redirect=${encodeURIComponent(redirectParam)}` : ""}` : `/register${redirectParam ? `?redirect=${encodeURIComponent(redirectParam)}` : ""}`}>
                {isRegister ? "Login" : "Create an account"}
              </Link>
            </p>
            <Link className="auth-browse" href="/batches">Browse open harvests</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function AuthField({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactElement<{ "aria-describedby"?: string }>;
}) {
  const descriptionId = [
    hint ? `${id}-hint` : null,
    error ? `${id}-error` : null,
  ]
    .filter(Boolean)
    .join(" ") || undefined;
  return (
    <div className={`field${error ? " field--error" : ""}`}>
      <label className="field__label" htmlFor={id}>{label}</label>
      {React.cloneElement(children, {
        "aria-describedby": descriptionId,
      })}
      {hint ? <p className="field__hint" id={`${id}-hint`}>{hint}</p> : null}
      {error ? <p className="field__error" id={`${id}-error`}>{error}</p> : null}
    </div>
  );
}
