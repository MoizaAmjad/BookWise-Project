"use client";

import { useState } from "react";
import Link from "next/link";

export function VerifyEmailForm({ token }: { token: string }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  async function verify() {
    setBusy(true);
    try {
      const response = await fetch("/api/auth/verify-email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) });
      const result = await response.json() as { message?: string; error?: string };
      setError(!response.ok);
      setMessage(result.message ?? result.error ?? "This verification link is invalid or expired.");
    } catch {
      setError(true);
      setMessage("We could not reach BookWise. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="auth-form">{token ? <button className="button button-primary auth-submit" type="button" disabled={busy} onClick={verify}>{busy ? "Verifying…" : "Verify email"}</button> : null}{message ? <p className={`form-message ${error ? "form-error" : "form-success"}`} role={error ? "alert" : "status"}>{message}</p> : null}{!token ? <p className="form-message form-error" role="alert">This verification link is invalid or expired.</p> : null}<p className="auth-switch"><Link href="/login">Continue to sign in</Link></p></div>;
}
