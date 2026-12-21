import type { ReactNode } from "react";

export function StatusBadge({ children, tone = "neutral" }: { children: ReactNode; tone?: "success" | "neutral" | "warning" }) {
  return <span className={`status-badge status-${tone}`}>{children}</span>;
}
