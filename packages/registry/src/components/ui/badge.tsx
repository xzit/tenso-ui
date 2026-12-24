import * as React from "react";
import { cn } from "@/lib/utils";

const variants = {
  "primary-muted": "bg-primary-muted text-primary-muted-foreground",
  primary: "bg-primary text-primary-foreground",
  secondary: "bg-muted text-foreground",
  outline: "border border-border text-foreground",
};

const sizes = {
  md: "gap-1 rounded-[max(var(--radius-sm),var(--radius-full))] px-2.5 py-0.5 text-xs",
  count: "h-4 min-w-4 justify-center rounded-full px-1 text-[10px] leading-none",
};

export type BadgeVariant = keyof typeof variants;
export type BadgeSize = keyof typeof sizes;

export interface BadgeStyleProps {
  /**
   * Look of the badge. `primary` is a solid fill in the theme color and `primary-muted` its soft version;
   * `secondary` is a soft gray fill.
   * @defaultValue "primary-muted"
   */
  variant?: BadgeVariant;
  /**
   * `count` is a small round badge for a number over an icon, such as the items in the cart.
   * @defaultValue "md"
   */
  size?: BadgeSize;
}

export function Badge({
  variant = "primary-muted",
  size = "md",
  className,
  ...props
}: React.ComponentProps<"span"> & BadgeStyleProps) {
  return (
    <span
      data-slot="badge"
      data-variant={variant}
      data-size={size}
      className={cn(
        "inline-flex w-fit items-center font-medium whitespace-nowrap",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
