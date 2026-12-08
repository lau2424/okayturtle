import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Okay Turtle",
    short_name: "Okay Turtle",
    description: "Dive pro theory exam practice",
    start_url: "/",
    display: "standalone",
    background_color: "#FBE9D8",
    theme_color: "#213E6D",
    // PNG obligatoires pour l'installation sur Android et iOS. Générés par scripts/make-icons.mjs.
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
