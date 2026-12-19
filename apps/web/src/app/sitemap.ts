import type { MetadataRoute } from "next";
import { siteUrl } from "~/lib/metadata";
import { source } from "~/lib/source";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["/", "/themes", "/builder", "/docs/changelog", ...source.getPages().map((page) => page.url)];
  return paths.map((path) => ({ url: new URL(path, siteUrl).toString() }));
}
