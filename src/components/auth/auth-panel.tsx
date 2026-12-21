import type { ReactNode } from "react";

export function AuthPanel({ eyebrow, title, description, children }: { eyebrow: string; title: string; description: string; children: ReactNode }) {
  return (
    <section className="auth-panel" aria-labelledby="auth-title">
      <div className="auth-panel-orb" aria-hidden="true">✧</div>
      <p className="eyebrow">{eyebrow}</p>
      <h1 id="auth-title">{title}</h1>
      <p className="auth-description">{description}</p>
      {children}
    </section>
  );
}
