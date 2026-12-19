import { llms } from "fumadocs-core/source/llms";
import { source } from "~/lib/source";
import { siteUrl } from "~/lib/metadata";

export const revalidate = false;

export async function GET() {
  const index = llms(source, {
    // Absolute links, so agents that fetch this file on its own can follow them.
    renderUrl: (item) => new URL(item.url, siteUrl).toString(),
  }).index();

  return new Response(index, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
