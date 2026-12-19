import { notFound } from "next/navigation";
import { renderOgImage } from "~/lib/og";
import { source } from "~/lib/source";

const sections: Record<string, string> = { blocks: "Blocks", primitives: "Primitives" };

export const revalidate = false;

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  const page = source.getPage(slug.slice(0, -1));
  if (!page) notFound();
  return renderOgImage({
    title: page.data.title,
    description: page.data.description,
    section: sections[page.slugs[0] ?? ""] ?? "Docs",
  });
}

/** One image per docs page, built at build time. The last segment is the file name. */
export function generateStaticParams() {
  return source.getPages().map((page) => ({ slug: [...page.slugs, "image.png"] }));
}
