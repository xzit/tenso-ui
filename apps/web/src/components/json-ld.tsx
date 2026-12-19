import { siteName, siteUrl } from "~/lib/metadata";

/**
 * Structured data for search engines, as a JSON-LD script. `<` is escaped so text from
 * frontmatter can't close the script tag.
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  const json = JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

/** Absolute URL on the production site, for structured data. */
export function absoluteUrl(path: string) {
  return new URL(path, siteUrl).toString();
}

/** BreadcrumbList from Home to the current page; the last crumb is the page itself. */
export function breadcrumbList(crumbs: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [{ name: siteName, path: "/" }, ...crumbs].map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  };
}
