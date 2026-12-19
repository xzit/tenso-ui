import * as React from "react";
import { cn } from "@/lib/utils";

export function Placeholder({ className, children, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="placeholder"
      className={cn(
        "flex aspect-video w-full items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground",
        className,
      )}
      {...props}
    >
      {children ?? (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-8"
        >
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="9" cy="9" r="2" />
          <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
        </svg>
      )}
    </div>
  );
}
