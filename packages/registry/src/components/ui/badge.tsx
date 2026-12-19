import * as React from "react";
import { cn } from "@/lib/utils";

const variants = {
  "primary-muted": "bg-primary-muted text-primary-muted-foreground",
  primary: "bg-primary text-primary-foreground",
  secondary: "bg-muted text-foreground",
  outline: "border border-border text-foreground",
};

export type BadgeVariant = keyof typeof variants;

export interface BadgeStyleProps {
  /**
   * Look of the badge. `primary` is a solid fill in the theme color and `primary-muted` its soft version;
   * `secondary` is a soft gray fill.
   * @defaultValue "primary-muted"
   */
  variant?: BadgeVariant;
}

export function Badge({
  variant = "primary-muted",
  className,
  ...props
}: React.ComponentProps<"span"> & BadgeStyleProps) {
  return (
    <span
      data-slot="badge"
      data-variant={variant}
      className={cn(
        "inline-flex w-fit items-center gap-1 rounded-[max(var(--radius-sm),var(--radius-full))] px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
