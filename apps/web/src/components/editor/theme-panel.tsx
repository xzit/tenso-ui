"use client";

import { Field } from "@base-ui/react/field";
import {
  BASE_COLORS,
  colorSwatch,
  decodeThemeId,
  encodeThemeId,
  FIELD_STYLES,
  findThemeColor,
  FONTS,
  grayScaleOf,
  isHexColor,
  HEADING_SCALES,
  HEADING_TRACKINGS,
  HEADING_WEIGHTS,
  RADII,
  SHADOWS,
  THEME_COLORS,
  type ThemeSelection,
} from "@tenso-ui/core";
import { Ban, Sparkles } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { isValidTheme } from "~/lib/project";
import { ColorPicker } from "./color-picker";
import { fieldClasses, PanelSection, Segmented, Swatch, SwatchGroup } from "./controls";
import { FontPicker } from "./font-picker";
import { StylePicker } from "./style-picker";

/**
 * Segmented options in the order people read them (smallest to largest),
 * which isn't the catalog order: catalog indexes are frozen by theme ids.
 * Options missing from `order`, such as new catalog entries, go last.
 */
function options(list: { id: string; title: string }[], order: string[]) {
  const rank = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length);
  return [...list].sort((a, b) => rank(a.id) - rank(b.id)).map((entry) => ({ value: entry.id, label: entry.title }));
}

const RADIUS_ORDER = ["none", "small", "medium", "large", "full"];
const WEIGHT_ORDER = ["medium", "semibold", "bold"];
const TRACKING_ORDER = ["normal", "tight", "tighter"];
const SCALE_ORDER = ["compact", "default", "large"];
/**
 * The theme controls, shared by /themes and the theme panel of /builder.
 * Every change produces a new theme id; a custom theme color is a hex color in it.
 */
export function ThemePanel({ theme, onChange }: { theme: string; onChange: (id: string) => void }) {
  const selection = decodeThemeId(theme);
  const autoGray = BASE_COLORS.find(
    (option) =>
      option.scale === grayScaleOf(BASE_COLORS[0]!, selection.color ? findThemeColor(selection.color) : undefined),
  );
  const customColor = selection.color && isHexColor(selection.color) ? selection.color : undefined;
  const headingFont = FONTS.find((font) => font.id === (selection.heading ?? selection.body));

  function set(patch: Partial<ThemeSelection>) {
    const next: ThemeSelection = { ...selection, ...patch };
    // Leave out keys set to undefined, so "none" stays "none".
    for (const key of Object.keys(next) as (keyof ThemeSelection)[]) if (next[key] === undefined) delete next[key];
    onChange(encodeThemeId(next));
  }

  return (
    <div className="flex flex-col gap-5">
      <PanelSection title="Style">
        <StylePicker selection={selection} onChange={onChange} />
        <p className="text-xs text-fd-muted-foreground">A starting point. Change any option below.</p>
      </PanelSection>

      <PanelSection title="Colors">
        <div className="flex flex-col gap-1 text-xs">
          <span className="text-fd-muted-foreground">Theme color</span>
          <SwatchGroup
            label="Theme color"
            value={selection.color ?? ""}
            onChange={(color) => set({ color: color || undefined })}
          >
            <Swatch value="" label="None">
              <Ban className="size-3.5" />
            </Swatch>
            {THEME_COLORS.map((color) => (
              <Swatch key={color.id} value={color.id} label={color.title} color={colorSwatch(color.id)} />
            ))}
          </SwatchGroup>
          {/* Set apart from the swatches so the hex row doesn't read as one more swatch. */}
          <div className="mt-2">
            <ColorPicker
              label="Custom theme color"
              value={customColor}
              placeholder="#6e56cf"
              onChange={(color) => set({ color })}
            />
          </div>
        </div>
        <div className="flex flex-col gap-1 text-xs">
          <span className="text-fd-muted-foreground">Base color</span>
          <SwatchGroup label="Base color" value={selection.base} onChange={(base) => set({ base })}>
            {BASE_COLORS.map((color) =>
              color.scale ? (
                <Swatch key={color.id} value={color.id} label={color.title} color={colorSwatch(color.scale)} />
              ) : (
                <Swatch key={color.id} value={color.id} label={`${color.title} (${autoGray?.title})`}>
                  <Sparkles className="size-3.5" />
                </Swatch>
              ),
            )}
          </SwatchGroup>
        </div>
      </PanelSection>

      <PanelSection title="Typography">
        <label className="flex flex-col gap-1 text-xs">
          <span className="text-fd-muted-foreground">Heading font</span>
          <FontPicker
            label="Heading font"
            value={selection.heading}
            noneLabel="Same as body"
            onChange={(heading) => set({ heading })}
          />
        </label>
        <label className="flex flex-col gap-1 text-xs">
          <span className="text-fd-muted-foreground">Body font</span>
          <FontPicker label="Body font" value={selection.body} onChange={(body) => body && set({ body })} />
        </label>
      </PanelSection>

      <PanelSection title="Headings">
        <div className="flex flex-col gap-1 text-xs">
          <span className="text-fd-muted-foreground">Weight</span>
          <Segmented
            label="Heading weight"
            options={options(HEADING_WEIGHTS, WEIGHT_ORDER)}
            value={selection.headingWeight ?? HEADING_WEIGHTS[0]!.id}
            onChange={(headingWeight) => set({ headingWeight })}
            disabled={headingFont?.singleWeight}
          />
        </div>
        {headingFont?.singleWeight && (
          <p className="text-xs text-fd-muted-foreground">
            {headingFont.name} has one weight, so headings use it at 400.
          </p>
        )}
        <div className="flex flex-col gap-1 text-xs">
          <span className="text-fd-muted-foreground">Size</span>
          <Segmented
            label="Heading size"
            options={options(HEADING_SCALES, SCALE_ORDER)}
            value={selection.headingScale ?? HEADING_SCALES[0]!.id}
            onChange={(headingScale) => set({ headingScale })}
          />
        </div>
        <div className="flex flex-col gap-1 text-xs">
          <span className="text-fd-muted-foreground">Letter spacing</span>
          <Segmented
            label="Heading tracking"
            options={options(HEADING_TRACKINGS, TRACKING_ORDER)}
            value={selection.headingTracking ?? HEADING_TRACKINGS[0]!.id}
            onChange={(headingTracking) => set({ headingTracking })}
          />
        </div>
      </PanelSection>

      <PanelSection title="Surfaces">
        <div className="flex flex-col gap-1 text-xs">
          <span className="text-fd-muted-foreground">Radius</span>
          <Segmented
            label="Radius"
            options={options(RADII, RADIUS_ORDER)}
            value={selection.radius}
            onChange={(radius) => set({ radius })}
          />
        </div>
        <div className="flex flex-col gap-1 text-xs">
          <span className="text-fd-muted-foreground">Shadow</span>
          <Segmented
            label="Card shadow"
            options={options(SHADOWS, [])}
            value={selection.shadow ?? SHADOWS[0]!.id}
            onChange={(shadow) => set({ shadow })}
          />
        </div>
        <div className="flex flex-col gap-1 text-xs">
          <span className="text-fd-muted-foreground">Fields</span>
          <Segmented
            label="Field style"
            options={options(FIELD_STYLES, [])}
            value={selection.fields ?? FIELD_STYLES[0]!.id}
            onChange={(fields) => set({ fields })}
          />
        </div>
      </PanelSection>

      <ThemeIdField theme={theme} onChange={onChange} />
    </div>
  );
}

/** Shows the current theme id and takes a pasted one. */
function ThemeIdField({ theme, onChange }: { theme: string; onChange: (id: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? theme;
  const invalid = draft !== null && draft.trim() !== "" && !isValidTheme(draft.trim());
  return (
    <PanelSection title="Theme ID">
      {/* Field links the input to its hint or its error, so a screen reader reads why it's invalid. */}
      <Field.Root invalid={invalid} className="flex flex-col gap-2">
        <Field.Control
          aria-label="Theme ID"
          spellCheck={false}
          value={value}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => {
            const next = event.currentTarget.value;
            setDraft(next);
            if (isValidTheme(next.trim())) onChange(next.trim());
          }}
          onBlur={() => setDraft(null)}
          className={cn(fieldClasses, "font-mono data-invalid:border-red-500")}
        />
        {invalid ? (
          <Field.Error match className="text-xs text-red-600">
            That isn&apos;t a theme ID from this catalog.
          </Field.Error>
        ) : (
          <Field.Description className="text-xs text-fd-muted-foreground">
            Paste an ID to load its theme.
          </Field.Description>
        )}
      </Field.Root>
    </PanelSection>
  );
}
