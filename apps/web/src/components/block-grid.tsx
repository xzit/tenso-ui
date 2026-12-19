import { existsSync } from "node:fs";
import { join } from "node:path";
import Link from "next/link";
import { PREVIEW_ASPECT_RATIO } from "~/lib/previews";
import { getRegistryIndex } from "~/lib/registry";

const previewsDir = join(process.cwd(), "public", "previews");

/**
 * Path of a block's WebP screenshot, or undefined when `pnpm previews` hasn't
 * captured it yet.
 */
export function previewImage(name: string, theme: "light" | "dark") {
  const file = `${name}-${theme}.webp`;
  return existsSync(join(previewsDir, file)) ? `/previews/${file}` : undefined;
}

export async function BlockGrid({ category }: { category: string }) {
  const blocks = (await getRegistryIndex()).filter(
    (entry) => entry.type === "registry:block" && entry.category === category,
  );

  return (
    <div className="not-prose grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
      {blocks.map((block) => {
        const light = previewImage(block.name, "light");
        const dark = previewImage(block.name, "dark") ?? light;
        const title = block.title ?? block.name;
        return (
          <Link
            key={block.name}
            href={`/docs/blocks/${block.name}`}
            className="group flex flex-col overflow-hidden rounded-xl border bg-fd-card transition-colors hover:border-fd-primary/40"
          >
            <div className="overflow-hidden border-b" style={{ aspectRatio: PREVIEW_ASPECT_RATIO }}>
              {light && dark ? (
                <>
                  <img src={light} alt="" loading="lazy" className="size-full object-cover object-top dark:hidden" />
                  <img
                    src={dark}
                    alt=""
                    loading="lazy"
                    className="hidden size-full object-cover object-top dark:block"
                  />
                </>
              ) : (
                <div className="flex size-full items-center justify-center bg-fd-muted text-sm text-fd-muted-foreground">
                  No preview yet
                </div>
              )}
            </div>
            <div className="flex flex-col gap-1 p-4">
              <span className="font-medium">{title}</span>
              {block.description && <span className="text-sm text-fd-muted-foreground">{block.description}</span>}
            </div>
          </Link>
        );
      })}
    </div>
  );
}
