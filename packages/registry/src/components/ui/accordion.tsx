import * as React from "react";
import { cn } from "@/lib/utils";

export function Accordion({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="accordion"
      className={cn("flex w-full flex-col divide-y divide-border border-y border-border", className)}
      {...props}
    />
  );
}

export function AccordionItem({ className, ...props }: React.ComponentProps<"details">) {
  return (
    <details
      data-slot="accordion-item"
      className={cn(
        "group [interpolate-size:allow-keywords]",
        // Opens and closes smoothly where the browser supports ::details-content; elsewhere it opens at once.
        "[&::details-content]:h-0 [&::details-content]:overflow-y-clip [&::details-content]:transition-[height,content-visibility] [&::details-content]:transition-discrete [&::details-content]:duration-200 motion-reduce:[&::details-content]:transition-none open:[&::details-content]:h-auto",
        className,
      )}
      {...props}
    />
  );
}

export interface AccordionTriggerOwnProps {
  /** Replaces the chevron. Pass your own SVG or icon component; it turns when the item opens. */
  icon?: React.ReactNode;
}

export function AccordionTrigger({
  className,
  children,
  icon,
  ...props
}: React.ComponentProps<"summary"> & AccordionTriggerOwnProps) {
  return (
    <summary
      data-slot="accordion-trigger"
      className={cn(
        "flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-left font-medium text-foreground",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden",
        className,
      )}
      {...props}
    >
      {children}
      <span
        data-slot="accordion-indicator"
        aria-hidden="true"
        className="flex shrink-0 text-muted-foreground transition-transform group-open:rotate-180 [&_svg]:size-4"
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
    </summary>
  );
}

export function AccordionContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="accordion-content" className={cn("pb-4 text-sm text-muted-foreground", className)} {...props} />
  );
}
