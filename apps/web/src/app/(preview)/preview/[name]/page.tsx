import { notFound } from "next/navigation";
import { PreviewContent } from "~/components/preview/preview-content";
import { previews } from "~/previews";

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(previews).map((name) => ({ name }));
}

export default async function PreviewPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const preview = previews[name];
  if (!preview) notFound();
  return <PreviewContent component={preview.component} kind={preview.kind} />;
}
