import * as React from "react";
import { cn } from "@/lib/utils";

export function Input({ className, type = "text", ...props }: React.ComponentProps<"input">) {
  return (
    <input
      data-slot="input"
      type={type}
      className={cn(
        "h-10 w-full min-w-0 rounded-field border-(length:--border-width-control) border-field-edge border-b-field-bottom bg-field px-3 text-sm text-foreground",
        "placeholder:text-placeholder focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-ring",
        "disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:[--input:--theme(--color-destructive-input)] aria-invalid:focus-visible:outline-destructive-ring",
        className,
      )}
      {...props}
    />
  );
}
