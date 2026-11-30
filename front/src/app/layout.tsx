import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { AuthProvider } from "@/components/auth/auth-provider";
import { ToastProvider } from "@/components/ui/toast";
import { InstallPrompt } from "@/components/ui/install-prompt";
import "./globals.css";

export const metadata: Metadata = {
  title: "Catálogo UPC",
  description: "Consulta y gestión del catálogo de productos UPC.",
  appleWebApp: { capable: true, title: "Catálogo UPC", statusBarStyle: "default" },
  icons: { apple: "/icon-180.png" },
};

export const viewport: Viewport = { themeColor: "#087f8c" };

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>
        <AuthProvider><ToastProvider>{children}<Suspense fallback={null}><InstallPrompt /></Suspense></ToastProvider></AuthProvider>
      </body>
    </html>
  );
}
