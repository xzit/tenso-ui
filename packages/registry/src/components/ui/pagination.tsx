import * as React from "react";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Pagination({
  className,
  "aria-label": ariaLabel = "Pagination",
  ...props
}: React.ComponentProps<"nav">) {
  return (
    <nav data-slot="pagination" aria-label={ariaLabel} className={cn("flex justify-center", className)} {...props} />
  );
}

export function PaginationList({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul data-slot="pagination-list" className={cn("flex items-center gap-1", className)} {...props} />;
}

export function PaginationItem(props: React.ComponentProps<"li">) {
  return <li data-slot="pagination-item" {...props} />;
}

export interface PaginationLinkOwnProps {
  /**
   * Marks the link as the current page.
   * @defaultValue false
   */
  active?: boolean;
}

export function PaginationLink({
  active = false,
  className,
  ...props
}: React.ComponentProps<"a"> & PaginationLinkOwnProps) {
  return (
    <a
      data-slot="pagination-link"
      data-active={active || undefined}
      aria-current={active ? "page" : undefined}
      className={buttonClass({ variant: active ? "outline" : "ghost", size: "icon", className })}
      {...props}
    />
  );
}

export interface PaginationStepOwnProps {
  /** Replaces the arrow. Pass your own SVG or icon component. */
  icon?: React.ReactNode;
}

export function PaginationPrevious({
  className,
  icon,
  children = "Previous",
  ...props
}: React.ComponentProps<"a"> & PaginationStepOwnProps) {
  return (
    <a
      data-slot="pagination-previous"
      rel="prev"
      className={buttonClass({ variant: "ghost", className: cn("px-3", className) })}
      {...props}
    >
      {icon ?? (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m15 18-6-6 6-6" />
        </svg>
      )}
      <span className="sr-only sm:not-sr-only">{children}</span>
    </a>
  );
}

export function PaginationNext({
  className,
  icon,
  children = "Next",
  ...props
}: React.ComponentProps<"a"> & PaginationStepOwnProps) {
  return (
    <a
      data-slot="pagination-next"
      rel="next"
      className={buttonClass({ variant: "ghost", className: cn("px-3", className) })}
      {...props}
    >
      <span className="sr-only sm:not-sr-only">{children}</span>
      {icon ?? (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m9 18 6-6-6-6" />
        </svg>
      )}
    </a>
  );
}

export function PaginationEllipsis({ className, ...props }: Omit<React.ComponentProps<"span">, "children">) {
  return (
    <span
      data-slot="pagination-ellipsis"
      aria-hidden="true"
      className={cn("flex size-10 items-center justify-center text-muted-foreground", className)}
      {...props}
    >
      …
    </span>
  );
}
