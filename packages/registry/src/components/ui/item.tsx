import * as React from "react";
import { cn } from "@/lib/utils";

/** A list of items, as a `<ul>`. Give each `Item` in it `as="li"`. */
export function ItemGroup({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul data-slot="item-group" className={cn("divide-y divide-border", className)} {...props} />;
}

const variants = {
  default: "py-4",
  outline: "rounded-lg border border-border bg-surface p-4 shadow-(--surface-shadow)",
  muted: "rounded-lg bg-muted p-4",
};

export type ItemVariant = keyof typeof variants;

export interface ItemStyleProps {
  /**
   * `default` has no box, for lists with lines between items. `outline` and `muted` are boxes.
   * @defaultValue "default"
   */
  variant?: ItemVariant;
  /**
   * Element to render. Use `li` inside `ItemGroup`.
   * @defaultValue "div"
   */
  as?: "div" | "li";
}

export function Item({
  variant = "default",
  as: Tag = "div",
  className,
  ...props
}: React.ComponentProps<"div"> & React.ComponentProps<"li"> & ItemStyleProps) {
  return (
    <Tag
      data-slot="item"
      data-variant={variant}
      className={cn("flex items-start gap-4 text-sm text-foreground", variants[variant], className)}
      {...props}
    />
  );
}

const mediaSizes = {
  sm: "size-12",
  md: "size-16",
  lg: "size-20",
  xl: "size-28",
};

export type ItemMediaSize = keyof typeof mediaSizes;

export interface ItemMediaStyleProps {
  /**
   * Size of the square: `sm` 3rem, `md` 4rem, `lg` 5rem, `xl` 7rem.
   * @defaultValue "md"
   */
  size?: ItemMediaSize;
}

/** A square that crops the image inside to fit. For an icon, use an `IconBox` in its place. */
export function ItemMedia({ size = "md", className, ...props }: React.ComponentProps<"div"> & ItemMediaStyleProps) {
  return (
    <div
      data-slot="item-media"
      data-size={size}
      className={cn(
        "shrink-0 overflow-hidden rounded-md *:size-full *:object-cover [&_[data-slot=placeholder]_svg]:size-5",
        mediaSizes[size],
        className,
      )}
      {...props}
    />
  );
}

export function ItemContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="item-content"
      className={cn("flex min-w-0 flex-1 flex-col gap-0.5 wrap-break-word", className)}
      {...props}
    />
  );
}

export function ItemTitle({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="item-title"
      className={cn("font-medium text-foreground [&_a]:hover:underline", className)}
      {...props}
    />
  );
}

export function ItemDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="item-description" className={cn("text-muted-foreground", className)} {...props} />;
}

export function ItemActions({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="item-actions" className={cn("flex shrink-0 items-center gap-2", className)} {...props} />;
}
