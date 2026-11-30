import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Catálogo de productos UPC",
    short_name: "Catálogo UPC",
    description: "Consulta y gestión del catálogo de productos UPC.",
    start_url: "/login",
    scope: "/",
    display: "standalone",
    background_color: "#f4f7f8",
    theme_color: "#087f8c",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
