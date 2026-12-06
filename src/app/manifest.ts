import type { MetadataRoute } from "next";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SnookerTrack",
    short_name: "SnookerTrack",
    description:
      "Live snooker scoring engine, points remaining math, foul handling, and friend group rankings.",
    start_url: basePath ? `${basePath}/` : "/",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#000000",
    icons: [
      {
        src: `${basePath}/icon-192.png`,
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: `${basePath}/icon-512.png`,
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: `${basePath}/icon.png`,
        sizes: "1024x1024",
        type: "image/png",
      },
    ],
  };
}
