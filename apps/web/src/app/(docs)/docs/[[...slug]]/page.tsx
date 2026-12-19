import { DocsBody, DocsDescription, DocsPage, DocsTitle } from "@fumadocs/base-ui/layouts/notebook/page";
import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { absoluteUrl, breadcrumbList, JsonLd } from "~/components/json-ld";
import { getMDXComponents } from "~/components/mdx";
import { blockCategories } from "~/lib/block-categories";
import { docsOgImageUrl, pageMetadata } from "~/lib/metadata";
import { getRegistryIndex } from "~/lib/registry";
import { source } from "~/lib/source";

/** Block pages link back to their category's card page, above the title. */
async function blockCategoryOf(slug: string[] | undefined) {
  if (slug?.length !== 2 || slug[0] !== "blocks") return;
  const entry = (await getRegistryIndex()).find((item) => item.name === slug[1] && item.type === "registry:block");
  return entry?.category ? blockCategories[entry.category] : undefined;
}

/**
 * Structured data for component pages: breadcrumbs everywhere under blocks and primitives,
 * plus SoftwareSourceCode for a single block or primitive. Guide pages get none.
 */
function componentJsonLd(
  page: { url: string; slugs: string[]; data: { title: string; description?: string; seoDescription?: string } },
  category: { slug: string; title: string } | undefined,
) {
  const [section, name] = page.slugs;
  if (section !== "blocks" && section !== "primitives") return [];
  const crumbs = [{ name: page.data.title, path: page.url }];
  if (category) crumbs.unshift({ name: category.title, path: `/docs/blocks/${category.slug}` });
  const isCategoryPage = section === "blocks" && !category;
  if (isCategoryPage || !name) return [breadcrumbList(crumbs)];
  return [
    breadcrumbList(crumbs),
    {
      "@type": "SoftwareSourceCode",
      name: page.data.title,
      description: page.data.seoDescription ?? page.data.description,
      url: absoluteUrl(page.url),
      codeRepository: "https://github.com/xzit/tenso-ui",
      programmingLanguage: "TypeScript",
      license: "https://opensource.org/licenses/MIT",
      isAccessibleForFree: true,
    },
  ];
}

type Props = { params: Promise<{ slug?: string[] }> };

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const page = source.getPage(slug);
  if (!page) notFound();
  const MDX = page.data.body;
  const category = await blockCategoryOf(slug);
  return (
    <DocsPage toc={page.data.toc} full={page.data.full}>
      {componentJsonLd(page, category).map((data) => (
        <JsonLd key={String(data["@type"])} data={data} />
      ))}
      {category && (
        <Link
          href={`/docs/blocks/${category.slug}`}
          className="inline-flex items-center gap-1 text-sm text-fd-muted-foreground hover:text-fd-foreground"
        >
          <ChevronLeft className="size-4" />
          {category.title}
        </Link>
      )}
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription>{page.data.description}</DocsDescription>
      <DocsBody>
        <MDX components={getMDXComponents()} />
      </DocsBody>
    </DocsPage>
  );
}

export function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = source.getPage(slug);
  if (!page) notFound();
  return pageMetadata({
    title: page.data.seoTitle ?? page.data.title,
    description: page.data.seoDescription ?? page.data.description,
    path: page.url,
    image: docsOgImageUrl(page.slugs),
  });
}
