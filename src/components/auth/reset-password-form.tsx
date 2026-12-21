"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

export function ResetPasswordForm({ token }: { token: string }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const password = String(new FormData(event.currentTarget).get("password") ?? "");
    try {
      const response = await fetch("/api/auth/reset-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password }) });
      const result = await response.json() as { message?: string; error?: string };
      setError(!response.ok);
      setMessage(result.message ?? result.error ?? "Please try again.");
    } catch {
      setError(true);
      setMessage("We could not reach BookWise. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!token) return <p className="form-message form-error" role="alert">This reset link is invalid or expired.</p>;
  return <form className="auth-form" onSubmit={submit}><div className="field"><label htmlFor="new-password">New password</label><input id="new-password" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={256} /><p className="field-hint">Use at least 8 characters.</p></div>{message ? <p className={`form-message ${error ? "form-error" : "form-success"}`} role={error ? "alert" : "status"}>{message}</p> : null}<button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? "Updating…" : "Update password"}</button><p className="auth-switch"><Link href="/login">Back to sign in</Link></p></form>;
}
