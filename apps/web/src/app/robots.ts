import type { MetadataRoute } from "next";
import { siteUrl } from "~/lib/metadata";

export default function robots(): MetadataRoute.Robots {
  return {
    // /preview pages only exist to be embedded in docs iframes and screenshots. They stay
    // crawlable so search engines can read their noindex; blocking them here would hide it and
    // leave their URLs indexed from the iframes.
    rules: { userAgent: "*", allow: "/", disallow: ["/api/"] },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
