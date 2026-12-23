import * as React from "react";
import { Placeholder } from "@/components/ui/placeholder";
import { cn } from "@/lib/utils";

/** An image as plain data, so it also works in a list from your store or in an Astro page. */
export interface MediaImage {
  /** Image URL. */
  src: string;
  /**
   * Alternative text. Leave it empty when the name is written next to the image.
   * @defaultValue ""
   */
  alt?: string;
  /** Width of the file in pixels. */
  width?: number;
  /** Height of the file in pixels. */
  height?: number;
}

/** An image as plain data, or an element of your own such as a `next/image`. */
export type MediaSource = MediaImage | React.ReactNode;

const isImage = (source: MediaSource): source is MediaImage =>
  typeof source === "object" && source !== null && "src" in source;

export interface MediaProps {
  /** The image: `{ src, alt }`, or an element of your own, shown as it is. Shows a placeholder when left out. */
  source?: MediaSource;
  /** Classes added to the image and to the placeholder, such as `aspect-square`. An element of your own keeps its own. */
  className?: string;
}

/** The image of a product, a cart line or any list item, with a placeholder until there is one. */
export function Media({ source, className }: MediaProps) {
  if (isImage(source)) {
    const { src, alt = "", width, height } = source;
    return (
      <img
        data-slot="media"
        src={src}
        alt={alt}
        width={width}
        height={height}
        className={cn("aspect-video w-full rounded-lg border-border bg-muted object-cover", className)}
      />
    );
  }
  return source ?? <Placeholder className={className} />;
}
