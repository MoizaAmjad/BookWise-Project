import type { ReactNode } from "react";

export function Modal({ title, children }: { title: string; children: ReactNode }) {
  return <dialog className="modal" aria-labelledby="modal-title"><h2 id="modal-title">{title}</h2>{children}</dialog>;
}
