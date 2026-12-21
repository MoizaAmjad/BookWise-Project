import type { ReactNode } from "react";

export function Toast({ children, tone = "success" }: { children: ReactNode; tone?: "success" | "error" }) {
  return <div className={`toast toast-${tone}`} role={tone === "error" ? "alert" : "status"}>{children}</div>;
}
