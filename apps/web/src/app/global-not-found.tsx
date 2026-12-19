import { RootProvider } from "@fumadocs/base-ui/provider/next";
import type { Metadata } from "next";
import { NotFoundPage } from "~/components/not-found-page";
import "./(docs)/docs.css";

/**
 * 404 for URLs that match no route. The app has two root layouts, (docs) and (preview),
 * so Next renders this page on its own (`experimental.globalNotFound` in next.config.ts)
 * and it brings its own <html>, styles and theme provider.
 */
export const metadata: Metadata = {
  title: "Page not found · tenso/ui",
  robots: { index: false },
};

export default function GlobalNotFound() {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <RootProvider>
          <NotFoundPage />
        </RootProvider>
      </body>
    </html>
  );
}
