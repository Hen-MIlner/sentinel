import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SENTINEL",
    short_name: "SENTINEL",
    description: "Your personal command centre.",
    start_url: "/",
    display: "standalone",
    orientation: "landscape",
    background_color: "#0a0c10",
    theme_color: "#0a0c10",
    icons: [{ src: "/icon", sizes: "512x512", type: "image/png" }],
  };
}
