"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import styles from "./install-prompt.module.css";

interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallPrompt() {
  const pathname = usePathname();
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [instructions, setInstructions] = useState(false);

  useEffect(() => {
    const onInstallable = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallEvent);
    };
    const onInstalled = () => { setInstalled(true); setInstallEvent(null); };
    window.addEventListener("beforeinstallprompt", onInstallable);
    window.addEventListener("appinstalled", onInstalled);
    const timer = window.setTimeout(() => {
      const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
      setInstalled(standalone);
      setIos(/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
    }, 0);
    return () => { window.clearTimeout(timer); window.removeEventListener("beforeinstallprompt", onInstallable); window.removeEventListener("appinstalled", onInstalled); };
  }, []);

  async function install() {
    if (ios && !installEvent) { setInstructions(true); return; }
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
  }

  if (pathname !== "/login" || installed || dismissed || (!installEvent && !ios)) return null;
  return <aside className={styles.prompt} aria-label="Instalar Catálogo UPC">
    <Image className={styles.icon} src="/logo-gobierno.webp" alt="" width={42} height={42} />
    <div className={styles.content}>
      <strong>Instala Catálogo UPC</strong>
      <p>Accede al catálogo desde la pantalla de inicio de tu dispositivo.</p>
      {instructions ? <p className={styles.instructions}>En Safari, toca Compartir y luego «Agregar a pantalla de inicio».</p> : null}
      <button className={styles.install} type="button" onClick={() => void install()}>{ios && !installEvent ? "Cómo instalar" : "Instalar aplicación"}</button>
    </div>
    <button className={styles.close} type="button" aria-label="Cerrar opción de instalación" onClick={() => setDismissed(true)}>×</button>
  </aside>;
}
