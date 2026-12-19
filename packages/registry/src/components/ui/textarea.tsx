import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * A multi-line field. It takes the field corners like Input, capped at rounded-md:
 * the theme's Full radius makes single-line controls pills, and several lines can't be one.
 */
export function Textarea({ className, rows = 4, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      rows={rows}
      className={cn(
        "w-full min-w-0 rounded-[min(var(--radius-field),var(--radius-md))] border-(length:--border-width-control) border-field-edge border-b-field-bottom bg-field px-3 py-2 text-sm text-foreground",
        "placeholder:text-placeholder focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-ring",
        "disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:[--input:--theme(--color-destructive-input)] aria-invalid:focus-visible:outline-destructive-ring",
        className,
      )}
      {...props}
    />
  );
}
