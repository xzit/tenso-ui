import { previewImage } from "~/components/block-grid";
import { blockCategories } from "~/lib/block-categories";
import { getRegistryIndex } from "~/lib/registry";
import { PAGE_TEMPLATES } from "~/lib/templates";
import type { EditorCategory, PreviewImages } from "./types";

/** Registry blocks grouped by category, in the docs' category order. */
export async function getEditorCatalog(): Promise<EditorCategory[]> {
  const index = await getRegistryIndex();
  const blocks = index.filter((entry) => entry.type === "registry:block");
  return Object.entries(blockCategories).map(([id, category]) => ({
    id,
    title: category.title,
    blocks: blocks
      .filter((entry) => entry.category === id)
      .map((entry) => {
        const light = previewImage(entry.name, "light");
        const dark = previewImage(entry.name, "dark") ?? light;
        return {
          name: entry.name,
          title: entry.title ?? entry.name,
          category: id,
          pro: entry.pro === true,
          ...(light && dark && { image: { light, dark } }),
        };
      }),
  }));
}

/** Screenshots of the page templates from `pnpm previews`, by template id; missing ones are left out. */
export function getTemplateImages(): Record<string, PreviewImages> {
  return Object.fromEntries(
    PAGE_TEMPLATES.flatMap((template) => {
      const light = previewImage(`template-${template.id}`, "light");
      const dark = previewImage(`template-${template.id}`, "dark") ?? light;
      return light && dark ? [[template.id, { light, dark }]] : [];
    }),
  );
}
