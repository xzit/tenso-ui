import { pageSchema } from "fumadocs-core/source/schema";
import { defineCollections } from "fumadocs-mdx/macro";
import { z } from "zod";

/** One MDX file per release in content/changelog, named after the version. */
const changelog = defineCollections({
  type: "doc",
  dir: "content/changelog",
  async: false,
  schema: pageSchema.extend({ version: z.string(), date: z.iso.date() }),
});

/** Releases, newest first. */
export function getReleases() {
  return [...changelog.entries].sort((a, b) => b.date.localeCompare(a.date));
}
