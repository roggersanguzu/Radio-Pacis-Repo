import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Radio Pacis Uganda",
    short_name: "Radio Pacis",
    description: "Live radio, trusted news and community programming from Northern Uganda.",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f4ef",
    theme_color: "#b5182b",
    orientation: "portrait-primary",
    categories: ["news", "music", "entertainment"],
    icons: [
      { src: "/brand/radio-pacis-app-icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/brand/radio-pacis-app-icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/brand/radio-pacis-app-icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
