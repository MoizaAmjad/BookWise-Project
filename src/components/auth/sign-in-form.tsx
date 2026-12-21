"use client";

import { useState, type FormEvent } from "react";
import { getSession, signIn } from "next-auth/react";
import Link from "next/link";

export function SignInForm() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const data = new FormData(event.currentTarget);
    const result = await signIn("credentials", {
      email: String(data.get("email") ?? ""),
      password: String(data.get("password") ?? ""),
      redirect: false,
    });
    if (!result || result.error) {
      setMessage("Email or password is incorrect.");
      setBusy(false);
      return;
    }
    const session = await getSession();
    const defaults = { CUSTOMER: "/account", STYLIST: "/stylist", ADMIN: "/admin" } as const;
    const role = session?.user?.role ?? "CUSTOMER";
    const returnTo = new URLSearchParams(window.location.search).get("returnTo");
    const roleRoot = defaults[role];
    const allowedRoleRoute = returnTo === roleRoot || returnTo?.startsWith(`${roleRoot}/`);
    const allowedBookingRoute = role === "CUSTOMER" && (returnTo === "/book" || returnTo?.startsWith("/book?"));
    const destination = returnTo && (allowedRoleRoute || allowedBookingRoute) ? returnTo : roleRoot;
    window.location.assign(destination);
  }

  return (
    <form className="auth-form" onSubmit={submit}>
      <div className="field"><label htmlFor="login-email">Email</label><input id="login-email" name="email" type="email" autoComplete="email" required maxLength={320} /></div>
      <div className="field"><label htmlFor="login-password">Password</label><input id="login-password" name="password" type="password" autoComplete="current-password" required maxLength={256} /></div>
      {message ? <p className="form-message form-error" role="alert">{message}</p> : null}
      <Link className="auth-inline-link" href="/forgot-password">Forgot password?</Link>
      <button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      <p className="auth-switch">New to BookWise? <Link href="/register">Create an account</Link></p>
    </form>
  );
}
