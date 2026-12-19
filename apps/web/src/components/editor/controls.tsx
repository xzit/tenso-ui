"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Tip } from "~/components/tip";

/** A labeled group in an editor side panel. */
export function PanelSection({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("flex flex-col gap-2", className)}>
      <h3 className="text-xs font-medium text-fd-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

export interface SegmentOption {
  value: string;
  label: string;
}

/**
 * A row of mutually exclusive buttons: a Base UI RadioGroup, so Tab reaches the
 * selected option and the arrow keys move between them.
 */
export function Segmented({
  label,
  options,
  value,
  onChange,
  disabled,
}: {
  label: string;
  options: SegmentOption[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <RadioGroup
      aria-label={label}
      value={value}
      onValueChange={(next) => onChange(next as string)}
      disabled={disabled}
      className="grid gap-1 rounded-lg border p-0.5 data-disabled:opacity-50"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((option) => (
        <Radio.Root
          key={option.value}
          value={option.value}
          className="cursor-default truncate rounded-md px-1.5 py-1 text-center text-xs text-fd-muted-foreground transition-colors outline-none hover:text-fd-accent-foreground focus-visible:ring-2 focus-visible:ring-fd-ring data-checked:bg-fd-accent data-checked:font-medium data-checked:text-fd-accent-foreground data-disabled:pointer-events-none"
        >
          {option.label}
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}

/** A labeled group of Swatches: a Base UI RadioGroup, moved through with the arrow keys. */
export function SwatchGroup({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <RadioGroup
      aria-label={label}
      value={value}
      onValueChange={(next) => onChange(next as string)}
      className="flex flex-wrap gap-1.5"
    >
      {children}
    </RadioGroup>
  );
}

/** A round color option inside a SwatchGroup. */
export function Swatch({
  value,
  color,
  label,
  children,
}: {
  value: string;
  color?: string;
  label: string;
  children?: ReactNode;
}) {
  return (
    <Tip label={label}>
      <Radio.Root
        value={value}
        aria-label={label}
        className="flex size-7 cursor-default items-center justify-center rounded-full border text-fd-muted-foreground ring-offset-2 ring-offset-fd-background transition-shadow outline-none focus-visible:ring-2 focus-visible:ring-fd-ring data-checked:ring-2 data-checked:ring-fd-primary"
        style={color ? { background: color } : undefined}
      >
        {children}
      </Radio.Root>
    </Tip>
  );
}

/** Classes for small text buttons in the editors. */
export const smallButton =
  "inline-flex h-8 items-center justify-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-3.5";

/**
 * Classes for text fields in the editors. Below sm the text is 16px, since iOS
 * zooms into any field with smaller text when it gets focus.
 */
export const fieldClasses =
  "h-8 w-full rounded-md border bg-fd-background px-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-fd-ring sm:text-sm";

/**
 * The look of every floating popup in the editors, glass as in Fumadocs' PopoverContent,
 * with the editors' rounded-lg instead of rounded-xl. It grows from its anchor (the `pop` animations in docs.css).
 */
const popupClasses =
  "z-50 origin-(--transform-origin) rounded-lg border bg-fd-popover/60 text-sm text-fd-popover-foreground shadow-lg backdrop-blur-lg outline-none data-closed:animate-pop-out data-open:animate-pop-in";

/**
 * A Base UI Select, Combobox or Menu popup: as wide as its trigger, max-h-80 and p-1.
 * It is a column so a search field can stay on top while the list scrolls.
 */
export const pickerPopupClasses = `${popupClasses} flex max-h-[min(20rem,var(--available-height))] w-(--anchor-width) max-w-[98vw] min-w-[240px] flex-col overflow-hidden p-1`;

/** A Base UI Popover popup that holds a small form. */
export const popoverPopupClasses = `${popupClasses} w-64 max-w-[98vw] p-2`;

/** An option in a Base UI Select or Combobox: the highlight follows the keyboard and the pointer. */
export const pickerItemClasses =
  "flex w-full cursor-default items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left outline-none select-none data-highlighted:bg-fd-accent data-highlighted:text-fd-accent-foreground";

/** The backdrop of a Base UI Dialog or AlertDialog, as in Fumadocs' search dialog. */
export const dialogBackdropClasses =
  "fixed inset-0 z-50 bg-fd-overlay backdrop-blur-xs data-closed:animate-fd-fade-out data-open:animate-fd-fade-in";

/**
 * A Base UI Dialog or AlertDialog popup, centered, with the look of Fumadocs' search dialog.
 * Unlike Search, which shrinks into place, it grows in like the popovers.
 */
export const dialogPopupClasses =
  "fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border bg-fd-popover text-fd-popover-foreground shadow-2xl outline-none data-closed:animate-dialog-out data-open:animate-dialog-in";

/** Classes for the main action of an editor toolbar. */
export const primaryButton =
  "inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-fd-primary px-3 text-xs font-medium text-fd-primary-foreground transition-opacity hover:opacity-90 [&_svg]:size-3.5";
