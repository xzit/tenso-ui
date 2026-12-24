import { DocsBody, DocsDescription, DocsPage, DocsTitle } from "@fumadocs/base-ui/layouts/notebook/page";
import type { Metadata } from "next";
import { getMDXComponents } from "~/components/mdx";
import { getReleases } from "~/lib/changelog";
import { pageMetadata } from "~/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Changelog",
  description:
    "What changed in each release of tenso/ui: new commands of the tenso CLI, new Tailwind CSS blocks and primitives, and theme options.",
  path: "/docs/changelog",
});

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

/**
 * Changelog inside the docs, with the docs sidebar and one table of contents entry per
 * release. Releases stay one MDX file each in content/changelog; /changelog redirects here.
 */
export default function ChangelogPage() {
  const releases = getReleases();
  const toc = releases.map((release) => ({
    title: `${release.version}: ${release.title}`,
    url: `#v${release.version}`,
    depth: 2,
  }));
  return (
    <DocsPage toc={toc}>
      <DocsTitle>Changelog</DocsTitle>
      <DocsDescription>What changed in each release of the CLI and the registry.</DocsDescription>
      <DocsBody>
        {releases.map((release) => {
          const MDX = release.body;
          const id = `v${release.version}`;
          return (
            <section key={release.version} className="not-first:mt-12 not-first:border-t not-first:pt-10">
              <h2 id={id} className="mt-0 scroll-mt-24">
                <a href={`#${id}`}>
                  {release.version}: {release.title}
                </a>
              </h2>
              <p className="-mt-4 text-sm text-fd-muted-foreground">
                <time dateTime={release.date}>{dateFormat.format(new Date(release.date))}</time>
              </p>
              <MDX components={getMDXComponents()} />
            </section>
          );
        })}
      </DocsBody>
    </DocsPage>
  );
}
