"use client";

import { Combobox } from "@base-ui/react/combobox";
import { FONTS, fontStack, type FontOption } from "@tenso-ui/core";
import { Check, ChevronsUpDown, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { loadFont } from "~/lib/fonts";
import { fieldClasses, pickerItemClasses, pickerPopupClasses } from "./controls";

const CATEGORY_TITLES = { sans: "Sans serif", display: "Display", serif: "Serif", mono: "Monospace" } as const;
const CATEGORIES = ["sans", "display", "serif", "mono"] as const;

/** Loads a font once its element scrolls into view, then reports it ready. */
export function useFontWhenVisible(id: string | undefined) {
  const ref = useRef<HTMLElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!id || !element) return;
    let cancelled = false;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      loadFont(id)
        .then(() => !cancelled && setReady(true))
        .catch(() => undefined);
    });
    observer.observe(element);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [id]);
  return { ref, ready };
}

function FontName({ font, className }: { font: FontOption; className?: string }) {
  const { ref, ready } = useFontWhenVisible(font.id);
  return (
    <span
      ref={ref}
      className={cn("truncate", className)}
      // Until the file is loaded the name shows in the site's font, so it never blinks.
      // The full stack keeps a generic fallback if the file can't be used.
      style={ready ? { fontFamily: fontStack(font) } : undefined}
    >
      {font.name}
    </span>
  );
}

/** One choice in the list: a catalog font, or the empty choice (`noneLabel`) with no font. */
interface FontEntry {
  id: string | undefined;
  name: string;
  font?: FontOption;
}

interface FontGroup {
  title: string | undefined;
  items: FontEntry[];
}

/**
 * Matches font names anywhere, and categories from their start, so "serif" or "mono"
 * keeps a whole category but "serif" leaves out "Sans serif".
 */
function matches(entry: FontEntry, query: string) {
  const text = query.trim().toLowerCase();
  if (!text) return true;
  if (entry.name.toLowerCase().includes(text)) return true;
  if (!entry.font) return false;
  const { category } = entry.font;
  return category.startsWith(text) || CATEGORY_TITLES[category].toLowerCase().startsWith(text);
}

/**
 * Picks a catalog font: a Base UI Combobox with a search field in its popup, the
 * fonts grouped by category. Each option is drawn in its own font, loaded only when
 * it scrolls into view. `noneLabel` adds an empty choice, e.g. "Same as body".
 */
export function FontPicker({
  label,
  value,
  onChange,
  noneLabel,
}: {
  label: string;
  value: string | undefined;
  onChange: (id: string | undefined) => void;
  noneLabel?: string;
}) {
  const groups = useMemo<FontGroup[]>(() => {
    const fonts = CATEGORIES.map((category) => ({
      title: CATEGORY_TITLES[category],
      items: FONTS.filter((font) => font.category === category).map((font) => ({ id: font.id, name: font.name, font })),
    }));
    return noneLabel ? [{ title: undefined, items: [{ id: undefined, name: noneLabel }] }, ...fonts] : fonts;
  }, [noneLabel]);
  const selected = groups.flatMap((group) => group.items).find((entry) => entry.id === value) ?? null;

  return (
    <Combobox.Root<FontEntry>
      items={groups}
      value={selected}
      onValueChange={(entry) => entry && onChange(entry.id)}
      itemToStringLabel={(entry) => entry.name}
      isItemEqualToValue={(item, current) => item.id === current.id}
      filter={matches}
    >
      <Combobox.Trigger
        aria-label={label}
        className={cn(fieldClasses, "flex items-center justify-between gap-2 text-left text-sm")}
      >
        {selected?.font ? (
          <FontName font={selected.font} />
        ) : (
          <span className="truncate text-fd-muted-foreground">{selected?.name ?? noneLabel}</span>
        )}
        <ChevronsUpDown className="size-3.5 shrink-0 text-fd-muted-foreground" />
      </Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner align="start" sideOffset={4} className="z-50">
          <Combobox.Popup aria-label={label} className={pickerPopupClasses}>
            <div className="flex items-center gap-2 border-b px-2 pb-1">
              <Search aria-hidden className="size-3.5 shrink-0 text-fd-muted-foreground" />
              <Combobox.Input
                placeholder="Search fonts"
                className="h-8 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-fd-muted-foreground sm:text-sm"
              />
            </div>
            <Combobox.Empty className="px-2 py-4 text-center text-sm text-fd-muted-foreground empty:hidden">
              No fonts found.
            </Combobox.Empty>
            <Combobox.List className="min-h-0 flex-1 overflow-y-auto overscroll-contain pt-1 scroll-py-1 empty:hidden">
              {(group: FontGroup) => (
                <Combobox.Group key={group.title ?? "none"} items={group.items}>
                  {group.title && (
                    <Combobox.GroupLabel className="px-2 pt-2 pb-1 text-xs text-fd-muted-foreground select-none">
                      {group.title}
                    </Combobox.GroupLabel>
                  )}
                  <Combobox.Collection>
                    {(entry: FontEntry) => (
                      <Combobox.Item key={entry.id ?? "none"} value={entry} className={pickerItemClasses}>
                        {entry.font ? (
                          <FontName font={entry.font} className="text-sm" />
                        ) : (
                          <span className="truncate text-fd-muted-foreground">{entry.name}</span>
                        )}
                        <Combobox.ItemIndicator>
                          <Check className="size-3.5 shrink-0" />
                        </Combobox.ItemIndicator>
                      </Combobox.Item>
                    )}
                  </Combobox.Collection>
                </Combobox.Group>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
