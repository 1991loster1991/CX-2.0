import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CX Taller | Aberturas",
    short_name: "CX Taller",
    description: "Presupuestos para aberturas de aluminio.",
    start_url: "/",
    display: "standalone",
    background_color: "#f3f5f0",
    theme_color: "#193d31",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}