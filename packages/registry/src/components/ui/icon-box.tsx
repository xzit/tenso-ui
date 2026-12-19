import * as React from "react";
import { cn } from "@/lib/utils";

const variants = {
  soft: "bg-primary-muted text-primary-muted-foreground",
  solid: "bg-primary text-primary-foreground",
  outline: "border border-border bg-background text-primary-muted-foreground",
  ghost: "text-primary-muted-foreground",
};

const sizes = {
  xs: "size-5 [&_svg]:size-3",
  sm: "size-8 [&_svg]:size-4",
  md: "size-10 [&_svg]:size-5",
  lg: "size-12 [&_svg]:size-6",
};

export type IconBoxVariant = keyof typeof variants;
export type IconBoxSize = keyof typeof sizes;

export interface IconBoxStyleProps {
  /**
   * Look of the box. Every variant follows the theme color, and gray without one. For another color, pass
   * Tailwind classes in `className` (`bg-rose-100 text-rose-700`).
   * @defaultValue "soft"
   */
  variant?: IconBoxVariant;
  /**
   * Size of the box; the icon inside scales with it.
   * @defaultValue "md"
   */
  size?: IconBoxSize;
  /**
   * `square` follows the theme's radius, `circle` is round.
   * @defaultValue "square"
   */
  shape?: "square" | "circle";
}

export function IconBox({
  variant = "soft",
  size = "md",
  shape = "square",
  className,
  ...props
}: React.ComponentProps<"span"> & IconBoxStyleProps) {
  return (
    <span
      data-slot="icon-box"
      data-variant={variant}
      data-size={size}
      className={cn(
        "inline-flex shrink-0 items-center justify-center [&_svg]:shrink-0",
        shape === "circle" ? "rounded-full" : "rounded-md",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
