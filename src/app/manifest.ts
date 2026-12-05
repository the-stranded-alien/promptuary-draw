import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Promptuary Draw",
    short_name: "Draw",
    description: "A browser-only studio for cloud and system architecture diagrams. Works offline.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f4f3fa",
    theme_color: "#d41a75",
    categories: ["productivity", "developer", "graphics"],
    icons: [
      { src: "/app-icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/app-icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/app-icons/icon-512-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
