import type { ReactNode } from "react";

export default function StatusTag({ active, children }: { active?: boolean; children: ReactNode }) {
  return <span className={active ? "mdst-tag mdst-success" : "mdst-tag mdst-tag--muted"}>{children}</span>;
}
