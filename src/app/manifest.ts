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
    icons: [{ src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
