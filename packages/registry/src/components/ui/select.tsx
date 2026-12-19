import * as React from "react";
import { cn } from "@/lib/utils";

export interface SelectOwnProps {
  /** Replaces the chevron at the end. Pass your own SVG or icon component. */
  icon?: React.ReactNode;
}

/**
 * Native `<select>` with a themed box and chevron. Pass `<option>` elements as children.
 * `className` goes to the wrapper, so set the width there; every other prop goes to the `<select>`.
 */
export function Select({ className, icon, children, ...props }: React.ComponentProps<"select"> & SelectOwnProps) {
  return (
    <span data-slot="select" className={cn("relative inline-flex w-full", className)}>
      <select
        data-slot="select-input"
        className={cn(
          "h-10 w-full min-w-0 cursor-pointer appearance-none rounded-field border-(length:--border-width-control) border-field-edge border-b-field-bottom bg-field ps-3 pe-9 text-sm text-foreground",
          "focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-ring",
          "disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:[--input:--theme(--color-destructive-input)] aria-invalid:focus-visible:outline-destructive-ring",
        )}
        {...props}
      >
        {children}
      </select>
      <span
        data-slot="select-indicator"
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-muted-foreground [&_svg]:size-4"
      >
        {icon ?? (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        )}
      </span>
    </span>
  );
}
