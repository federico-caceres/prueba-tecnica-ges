"use client";

import { cloneElement, useId, type ReactElement } from "react";
import styles from "./tooltip.module.css";

export function Tooltip({ label, children }: { label: string; children: ReactElement }) {
  const id = useId();
  const control = cloneElement(children as ReactElement<{ "aria-describedby"?: string }>, { "aria-describedby": id });
  return <span className={styles.wrapper}>
    {control}
    <span className={styles.bubble} id={id} role="tooltip">{label}</span>
  </span>;
}
