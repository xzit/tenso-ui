import type { Metadata } from "next";
import { Suspense } from "react";
import { BuilderSeo, builderSeo } from "~/components/editor/app-seo";
import { BuilderEditor } from "~/components/editor/builder-editor";
import { getEditorCatalog, getTemplateImages } from "~/components/editor/catalog-data";
import { EditorFallback } from "~/components/editor/editor-shell";
import { pageMetadata } from "~/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: builderSeo.title,
  description: builderSeo.description,
  path: "/builder",
});

export default async function BuilderPage() {
  const catalog = await getEditorCatalog();
  return (
    <>
      <BuilderSeo />
      <Suspense fallback={<EditorFallback label="the builder" />}>
        <BuilderEditor catalog={catalog} templateImages={getTemplateImages()} />
      </Suspense>
    </>
  );
}
