import * as React from "react";
import { cn } from "@/lib/utils";

// Arbitrary values, not the text-display / text-title / text-subtitle utilities:
// cn() reads those unknown names as a text color and drops one of them next to text-foreground.
const sizes = {
  display: "text-(length:--text-display)/(--text-display--line-height)",
  title: "text-(length:--text-title)/(--text-title--line-height)",
  subtitle: "text-(length:--text-subtitle)/(--text-subtitle--line-height)",
};

export type HeadingSize = keyof typeof sizes;

export interface HeadingStyleProps {
  /**
   * Size role, which grows with the screen and follows the theme's heading size: `display` for hero and page
   * titles, `title` for section titles, `subtitle` for smaller headings. A Tailwind size in `className` (`text-lg`)
   * replaces it.
   * @defaultValue "title"
   */
  size?: HeadingSize;
  /**
   * Heading level to render. Pick it by the page outline, not by the size.
   * @defaultValue "h2"
   */
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
}

export function Heading({
  as: Tag = "h2",
  size = "title",
  className,
  ...props
}: React.ComponentProps<"h2"> & HeadingStyleProps) {
  return (
    <Tag
      data-slot="heading"
      data-size={size}
      className={cn(
        "font-heading font-(--heading-weight) tracking-(--heading-tracking) text-foreground",
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
