"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

export function RequestResetForm() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const email = String(new FormData(event.currentTarget).get("email") ?? "");
    try {
      const response = await fetch("/api/auth/request-reset", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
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

  return <form className="auth-form" onSubmit={submit}><div className="field"><label htmlFor="reset-email">Email</label><input id="reset-email" name="email" type="email" autoComplete="email" required maxLength={320} /></div>{message ? <p className={`form-message ${error ? "form-error" : "form-success"}`} role={error ? "alert" : "status"}>{message}</p> : null}<button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button><p className="auth-switch"><Link href="/login">Back to sign in</Link></p></form>;
}
