import type { MetadataRoute } from "next";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/seo";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} — Gaming PC & Hardware Store`,
    short_name: SITE_NAME,
    description: SITE_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: "#090b10",
    theme_color: "#090b10",
    icons: [
      {
        src: "/forge-icon.svg?v=2",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/favicon.png?v=2",
        sizes: "96x96",
        type: "image/png",
      },
    ],
  };
}
