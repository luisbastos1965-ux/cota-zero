import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "COTA ZERO — Relevo e Bacias Hidrográficas",
    short_name: "Cota Zero",
    description:
      "Simulador sistémico mobile-first de perfil topográfico, litologia (granito, calcário, basalto) e escoamento em Portugal.",
    start_url: "/",
    display: "standalone",
    background_color: "#0c0a09",
    theme_color: "#0c0a09",
    orientation: "portrait",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
