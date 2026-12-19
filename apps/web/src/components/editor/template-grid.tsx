"use client";

import { cn } from "@/lib/utils";
import type { PreviewMode } from "~/lib/preview-protocol";
import type { PreviewImages } from "./types";
import { PREVIEW_ASPECT_RATIO } from "~/lib/previews";
import { PAGE_TEMPLATES, type PageTemplate } from "~/lib/templates";

/**
 * One card per page template (src/lib/templates.ts) with its screenshot in the project's
 * color mode, or a placeholder until `pnpm previews` captures it. /builder shows it on
 * the canvas of an empty page. Screenshots show the default navbar and footer.
 */
export function TemplateGrid({
  mode,
  images,
  onPick,
  className,
}: {
  mode: PreviewMode;
  /** Screenshots from `pnpm previews`, by template id. */
  images: Record<string, PreviewImages>;
  onPick: (template: PageTemplate) => void;
  className?: string;
}) {
  return (
    <ul className={cn("grid gap-4 sm:grid-cols-2", className)}>
      {PAGE_TEMPLATES.map((template) => {
        const image = images[template.id];
        return (
          <li
            key={template.id}
            className={cn(
              "relative flex flex-col gap-2 rounded-lg border bg-fd-background p-2 text-start transition-colors",
              "hover:border-fd-primary/50 hover:bg-fd-accent/50 has-focus-visible:outline-2 has-focus-visible:outline-fd-ring",
            )}
          >
            <div
              className="pointer-events-none overflow-hidden rounded-md border bg-fd-muted"
              style={{ aspectRatio: PREVIEW_ASPECT_RATIO }}
              aria-hidden
            >
              {image ? (
                <img src={image[mode]} alt="" loading="lazy" className="size-full object-cover object-top" />
              ) : (
                <div className="flex size-full items-center justify-center text-sm text-fd-muted-foreground">
                  No preview yet
                </div>
              )}
            </div>
            <div className="flex flex-col gap-0.5 px-1 pb-1">
              <button
                type="button"
                onClick={() => onPick(template)}
                // Stretches over the whole card, so the card is one click target.
                className="text-start text-sm font-medium text-fd-foreground outline-none before:absolute before:inset-0"
              >
                {template.title}
              </button>
              <span className="text-xs text-fd-muted-foreground">{template.description}</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
