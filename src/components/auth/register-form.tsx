"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

export function RegisterForm() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const response = await fetch("/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      const result = await response.json() as { message?: string; error?: string };
      setError(!response.ok);
      setMessage(result.message ?? result.error ?? "We could not create your account. Please try again.");
    } catch {
      setError(true);
      setMessage("We could not reach BookWise. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={submit}>
      <div className="field"><label htmlFor="register-name">Name</label><input id="register-name" name="name" autoComplete="name" required minLength={2} maxLength={120} /></div>
      <div className="field"><label htmlFor="register-email">Email</label><input id="register-email" name="email" type="email" autoComplete="email" required maxLength={320} /></div>
      <div className="field"><label htmlFor="register-phone">Phone <span className="optional-label">Optional</span></label><input id="register-phone" name="phone" type="tel" autoComplete="tel" maxLength={40} /></div>
      <div className="field"><label htmlFor="register-password">Password</label><input id="register-password" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={256} /><p className="field-hint">Use at least 8 characters.</p></div>
      {message ? <p className={`form-message ${error ? "form-error" : "form-success"}`} role={error ? "alert" : "status"}>{message}</p> : null}
      <button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? "Creating account…" : "Create account"}</button>
      <p className="auth-switch">Already have an account? <Link href="/login">Sign in</Link></p>
    </form>
  );
}
