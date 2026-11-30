import styles from "./feedback.module.css";
import type { ReactNode } from "react";

export function Feedback({ kind = "error", children, title }: { kind?: "error" | "empty" | "info"; children: ReactNode; title?: string }) {
  return <div className={`${styles.feedback} ${styles[kind]}`} role={kind === "error" ? "alert" : "status"}>
    {title ? <strong>{title}</strong> : null}<div>{children}</div>
  </div>;
}
