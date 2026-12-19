import * as React from "react";
import { cn } from "@/lib/utils";

const sizes = {
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-12 text-base",
};

export type AvatarSize = keyof typeof sizes;

export interface AvatarOwnProps {
  /** Image URL. Without it the avatar shows `fallback`. */
  src?: string;
  /**
   * Alternative text of the image. Leave it empty when a name sits next to the avatar.
   * @defaultValue ""
   */
  alt?: string;
  /** Shown when there is no `src`, usually initials or an icon. Shows a person icon when left out. */
  fallback?: React.ReactNode;
  /**
   * Width and height: `sm` 2rem, `md` 2.5rem, `lg` 3rem.
   * @defaultValue "md"
   */
  size?: AvatarSize;
}

export function Avatar({
  src,
  alt = "",
  fallback,
  size = "md",
  className,
  ...props
}: Omit<React.ComponentProps<"span">, "children"> & AvatarOwnProps) {
  return (
    <span
      data-slot="avatar"
      data-size={size}
      // Without an image, the alternative text names the whole avatar.
      role={!src && alt ? "img" : undefined}
      aria-label={!src && alt ? alt : undefined}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted font-medium text-muted-foreground",
        sizes[size],
        className,
      )}
      {...props}
    >
      {src ? (
        <img data-slot="avatar-image" src={src} alt={alt} className="size-full object-cover" />
      ) : (
        <span data-slot="avatar-fallback" aria-hidden="true" className="flex size-full items-center justify-center">
          {fallback ?? (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-1/2"
            >
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21a8 8 0 0 1 16 0" />
            </svg>
          )}
        </span>
      )}
    </span>
  );
}

/** Row of overlapping avatars, each one ringed in the page color. */
export function AvatarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="avatar-group"
      className={cn("flex -space-x-2 *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-background", className)}
      {...props}
    />
  );
}
