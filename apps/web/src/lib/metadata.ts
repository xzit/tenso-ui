import type { Metadata } from "next";

export const siteName = "tenso/ui";
export const siteUrl = "https://ui.tenso.co";

type PageMetadata = { title: string; description?: string; path: string; image?: string };

/**
 * Metadata for one page: title, description, canonical URL and Open Graph. Next replaces
 * the layout's `openGraph` object as a whole when a page sets its own, so the site-wide
 * fields are repeated here. Pages that use an `opengraph-image` file leave `image` out.
 */
export function pageMetadata({ title, description, path, image }: PageMetadata): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      siteName,
      type: "website",
      locale: "en_US",
      url: path,
      title,
      description,
      ...(image && { images: image }),
    },
  };
}

/** URL of the generated Open Graph image for a docs page (see app/(docs)/og/docs). */
export function docsOgImageUrl(slugs: string[]) {
  return ["/og/docs", ...slugs, "image.png"].join("/");
}
