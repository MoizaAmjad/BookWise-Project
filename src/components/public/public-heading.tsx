import type { ReactNode } from "react";

export function PublicHeading({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro: string; children?: ReactNode }) {
  return <div className="public-heading"><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{intro}</p>{children}</div>;
}

export function PublicError({ children = "This information is unavailable right now. Please try again shortly." }: { children?: string }) {
  return <div className="public-message" role="status"><strong>We couldn’t load this page.</strong><p>{children}</p></div>;
}

export function EmptyContent({ children }: { children: string }) {
  return <div className="public-message"><strong>Nothing to show yet.</strong><p>{children}</p></div>;
}
