import { notFound } from "next/navigation";
import { PreviewContent } from "~/components/preview/preview-content";
import { previews } from "~/previews";

export const dynamicParams = false;

/** One page per variant a preview lists, such as /preview/newsletter-3/dark. */
export function generateStaticParams() {
  return Object.entries(previews).flatMap(([name, preview]) =>
    Object.keys(preview.variants ?? {}).map((variant) => ({ name, variant })),
  );
}

export default async function PreviewVariantPage({ params }: { params: Promise<{ name: string; variant: string }> }) {
  const { name, variant } = await params;
  const preview = previews[name];
  const entry = preview?.variants?.[variant];
  if (!preview || !entry) notFound();
  return <PreviewContent component={entry.component} kind={preview.kind} />;
}
