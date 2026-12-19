"use client";

import {
  BASE_COLORS,
  colorSwatch,
  encodeThemeId,
  FONTS,
  fontStack,
  grayScaleOf,
  RADII,
  SCALES,
  THEME_COLORS,
  THEME_STYLES,
  type ThemeSelection,
  type ThemeStyle,
} from "@tenso-ui/core";
import { Select } from "@base-ui/react/select";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { fieldClasses, pickerItemClasses, pickerPopupClasses } from "./controls";
import { useFontWhenVisible } from "./font-picker";

/** The name of a style, drawn in its heading font once that font has loaded. */
function StyleName({ style, className }: { style: ThemeStyle; className?: string }) {
  const font = FONTS.find((entry) => entry.id === (style.selection.heading ?? style.selection.body));
  const { ref, ready } = useFontWhenVisible(font?.id);
  return (
    <span
      ref={ref}
      className={cn("truncate", className)}
      style={ready && font ? { fontFamily: fontStack(font) } : undefined}
    >
      {style.name}
    </span>
  );
}

/** Base color, theme color and radius of a style, as small samples. */
function StyleSample({ selection }: { selection: ThemeSelection }) {
  const base = BASE_COLORS.find((color) => color.id === selection.base);
  const accent = THEME_COLORS.find((color) => color.id === selection.color);
  const radius = RADII.find((entry) => entry.id === selection.radius);
  const gray = base ? grayScaleOf(base, accent) : "gray";
  const dots = [colorSwatch(gray), accent ? colorSwatch(accent.id) : SCALES[gray]!.light[11]];
  return (
    <span aria-hidden className="flex shrink-0 items-center gap-1">
      {dots.map((color, index) => (
        <span key={index} className="size-3 rounded-full border" style={{ background: color }} />
      ))}
      <span
        className="ml-0.5 size-3 border-t-2 border-l-2 border-fd-muted-foreground"
        style={{ borderTopLeftRadius: `calc(0.5rem * ${radius?.factor ?? 1})` }}
      />
    </span>
  );
}

/**
 * Picks a style: a named set of theme options, in a Base UI Select. Each option shows
 * its name in its heading font, its colors and its radius. Shows "Custom" when the
 * theme matches no style.
 */
export function StylePicker({ selection, onChange }: { selection: ThemeSelection; onChange: (id: string) => void }) {
  const id = encodeThemeId(selection);
  const current = THEME_STYLES.find((style) => encodeThemeId(style.selection) === id) ?? null;

  return (
    <Select.Root<ThemeStyle>
      value={current}
      onValueChange={(style) => style && onChange(encodeThemeId(style.selection))}
      itemToStringLabel={(style) => style.name}
      isItemEqualToValue={(item, value) => item.name === value.name}
    >
      <Select.Trigger
        aria-label="Style"
        className={cn(fieldClasses, "flex items-center justify-between gap-2 text-left text-sm")}
      >
        {current ? <StyleName style={current} /> : <span className="truncate text-fd-muted-foreground">Custom</span>}
        <span className="flex items-center gap-2">
          {current && <StyleSample selection={current.selection} />}
          <ChevronsUpDown className="size-3.5 shrink-0 text-fd-muted-foreground" />
        </span>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner align="start" sideOffset={4} alignItemWithTrigger={false} className="z-50">
          <Select.Popup className={pickerPopupClasses}>
            <Select.List className="min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-py-1">
              {THEME_STYLES.map((style) => (
                <Select.Item key={style.name} value={style} className={pickerItemClasses}>
                  <span className="flex min-w-0 flex-1 items-center justify-between gap-3">
                    <Select.ItemText className="min-w-0 truncate">
                      <StyleName style={style} className="text-sm" />
                    </Select.ItemText>
                    <StyleSample selection={style.selection} />
                  </span>
                  <span className="flex w-3.5 shrink-0 justify-center">
                    <Select.ItemIndicator>
                      <Check className="size-3.5" />
                    </Select.ItemIndicator>
                  </span>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
