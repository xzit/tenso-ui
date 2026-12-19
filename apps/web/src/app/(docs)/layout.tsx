import { RootProvider } from "@fumadocs/base-ui/provider/next";
import type { Metadata } from "next";
import { UmamiAnalytics } from "~/components/umami-analytics";
import { siteName, siteUrl } from "~/lib/metadata";
import "./docs.css";
import { TipProvider } from "~/components/tip";

export const metadata: Metadata = {
  title: { default: siteName, template: `%s · ${siteName}` },
  description:
    "Free, open-source website blocks built with Tailwind CSS. Theme them, lay out pages in a visual builder and copy the code into your project with one CLI.",
  metadataBase: new URL(siteUrl),
  // No canonical or og:url here: every page inherits them, and a page that forgot pageMetadata()
  // would point search engines at the home page. Each page sets its own through pageMetadata().
  openGraph: { siteName, type: "website", locale: "en_US" },
  // X falls back to og:image when twitter:image is missing.
  twitter: { card: "summary_large_image" },
};

export default function DocsRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <RootProvider>
          <TipProvider>{children}</TipProvider>
        </RootProvider>
        <UmamiAnalytics />
      </body>
    </html>
  );
}
