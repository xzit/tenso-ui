"use client";

import { Tabs } from "@base-ui/react/tabs";
import { Check, Plus } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { isLayoutSlot, type ProjectLayout } from "~/lib/project";
import { PREVIEW_ASPECT_RATIO } from "~/lib/previews";
import type { EditorCategory } from "./types";

/**
 * The block categories with their screenshots. Picking a block adds it to the
 * page; picking a navbar or footer replaces the one every page shares.
 */
export function BlockCatalog({
  catalog,
  layout,
  onAdd,
}: {
  catalog: EditorCategory[];
  /** The project's navbar and footer, marked as in use. */
  layout?: ProjectLayout;
  onAdd: (name: string) => void;
}) {
  const [category, setCategory] = useState(catalog[0]?.id);
  const active = catalog.find((entry) => entry.id === category) ?? catalog[0];
  const slot = layout && isLayoutSlot(active?.id) ? active.id : undefined;

  return (
    <Tabs.Root value={active?.id} onValueChange={(next) => setCategory(next as string)} className="flex flex-col gap-3">
      <Tabs.List aria-label="Block categories" className="flex flex-wrap gap-1">
        {catalog.map((entry) => (
          <Tabs.Tab
            key={entry.id}
            value={entry.id}
            className="rounded-full border px-2.5 py-1 text-xs text-fd-muted-foreground transition-colors outline-none hover:text-fd-accent-foreground focus-visible:ring-2 focus-visible:ring-fd-ring data-active:border-fd-primary data-active:bg-fd-accent data-active:text-fd-accent-foreground"
          >
            {entry.title}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {slot && (
        <p className="text-xs text-fd-muted-foreground">Every page shares one {slot}. Picking another replaces it.</p>
      )}
      <Tabs.Panel value={active?.id} render={<ul />} className="flex flex-col gap-3 outline-none">
        {active?.blocks.map((block) => {
          const inUse = slot !== undefined && layout?.[slot] === block.name;
          return (
            <li key={block.name}>
              <button
                type="button"
                onClick={() => onAdd(block.name)}
                aria-current={inUse || undefined}
                className={cn(
                  "group flex w-full flex-col overflow-hidden rounded-lg border text-left transition-colors hover:border-fd-primary/50",
                  inUse && "border-fd-primary",
                )}
              >
                <div className="w-full overflow-hidden border-b" style={{ aspectRatio: PREVIEW_ASPECT_RATIO }}>
                  {block.image ? (
                    <>
                      <img
                        src={block.image.light}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover object-top dark:hidden"
                      />
                      <img
                        src={block.image.dark}
                        alt=""
                        loading="lazy"
                        className="hidden size-full object-cover object-top dark:block"
                      />
                    </>
                  ) : (
                    <div className="flex size-full items-center justify-center bg-fd-muted text-xs text-fd-muted-foreground">
                      No preview yet
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 px-2.5 py-2 text-sm">
                  <span className="min-w-0 flex-1 truncate">{block.title}</span>
                  {block.pro && <span className="rounded-full border px-1.5 text-[10px] font-medium">Pro</span>}
                  {inUse ? (
                    <Check className="size-3.5 text-fd-primary" aria-label="In use" />
                  ) : (
                    <Plus
                      className="size-3.5 text-fd-muted-foreground group-hover:text-fd-primary"
                      aria-label={slot ? "Use" : "Add"}
                    />
                  )}
                </div>
              </button>
            </li>
          );
        })}
      </Tabs.Panel>
    </Tabs.Root>
  );
}
