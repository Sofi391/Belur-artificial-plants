import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/data";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/picks", "/my-picks", "/inquiry"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}