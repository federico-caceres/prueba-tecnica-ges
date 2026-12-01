"use client";

import { cloneElement, useEffect, useId, useRef, useState, type ReactElement } from "react";
import { createPortal } from "react-dom";
import styles from "./tooltip.module.css";

export function Tooltip({ label, children, placement = "top" }: { label: string; children: ReactElement; placement?: "top" | "bottom" }) {
  const id = useId();
  const wrapper = useRef<HTMLSpanElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);
  const [position, setPosition] = useState({ left: 0, top: 0 });

  useEffect(() => {
    if (!visible) return;
    const update = () => {
      const anchor = wrapper.current?.getBoundingClientRect();
      const tip = bubble.current?.getBoundingClientRect();
      if (!anchor || !tip) return;
      const left = Math.max(8, Math.min(anchor.left + anchor.width / 2 - tip.width / 2, window.innerWidth - tip.width - 8));
      const above = anchor.top - tip.height - 10;
      const below = anchor.bottom + 10;
      const top = placement === "bottom" ? (below + tip.height <= window.innerHeight ? below : above) : (above >= 8 ? above : below);
      setPosition({ left, top: Math.max(8, Math.min(top, window.innerHeight - tip.height - 8)) });
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => { window.removeEventListener("resize", update); window.removeEventListener("scroll", update, true); };
  }, [visible, placement]);

  const control = cloneElement(children as ReactElement<{ "aria-describedby"?: string }>, { "aria-describedby": id });
  return <span ref={wrapper} className={styles.wrapper} onMouseEnter={() => setVisible(true)} onMouseLeave={() => setVisible(false)} onFocus={() => setVisible(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setVisible(false); }}>
    {control}
    {typeof document !== "undefined" && createPortal(<span ref={bubble} className={styles.bubble} id={id} role="tooltip" style={{ left: position.left, top: position.top, visibility: visible ? "visible" : "hidden" }}>{label}</span>, document.body)}
  </span>;
}
