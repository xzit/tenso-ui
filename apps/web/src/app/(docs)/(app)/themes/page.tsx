import type { Metadata } from "next";
import { Suspense } from "react";
import { ThemesSeo, themesSeo } from "~/components/editor/app-seo";
import { getEditorCatalog } from "~/components/editor/catalog-data";
import { EditorFallback } from "~/components/editor/editor-shell";
import { ThemesEditor } from "~/components/editor/themes-editor";
import { pageMetadata } from "~/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: themesSeo.title,
  description: themesSeo.description,
  path: "/themes",
});

export default async function ThemesPage() {
  const catalog = await getEditorCatalog();
  return (
    <>
      <ThemesSeo />
      <Suspense fallback={<EditorFallback label="themes" />}>
        <ThemesEditor catalog={catalog} />
      </Suspense>
    </>
  );
}
