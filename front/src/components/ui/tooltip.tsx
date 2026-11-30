"use client";

import { cloneElement, useId, type ReactElement } from "react";
import styles from "./tooltip.module.css";

export function Tooltip({ label, children, placement = "top" }: { label: string; children: ReactElement; placement?: "top" | "bottom" }) {
  const id = useId();
  const control = cloneElement(children as ReactElement<{ "aria-describedby"?: string }>, { "aria-describedby": id });
  return <span className={styles.wrapper}>
    {control}
    <span className={`${styles.bubble} ${placement === "bottom" ? styles.bottom : ""}`} id={id} role="tooltip">{label}</span>
  </span>;
}
