import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Ino Explore",
    short_name: "Ino",
    description: "Discover creator content and products with Ino.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    theme_color: "#f5f4f0",
    background_color: "#f5f4f0",
    icons: [
      { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
