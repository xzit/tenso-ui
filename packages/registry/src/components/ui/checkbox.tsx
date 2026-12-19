import * as React from "react";
import { cn } from "@/lib/utils";

export interface CheckboxOwnProps {
  /** Replaces the check mark. Pass your own SVG or icon component. */
  icon?: React.ReactNode;
}

/**
 * Native checkbox with a themed box. `className` goes to the wrapper;
 * every other prop goes to the `<input type="checkbox">`.
 */
export function Checkbox({
  className,
  icon,
  ...props
}: Omit<React.ComponentProps<"input">, "type"> & CheckboxOwnProps) {
  return (
    <span data-slot="checkbox" className={cn("relative inline-flex size-4 shrink-0", className)}>
      <input
        data-slot="checkbox-input"
        type="checkbox"
        className={cn(
          "peer size-4 shrink-0 cursor-pointer appearance-none rounded-sm border-(length:--border-width-control) border-input bg-field",
          "checked:border-primary checked:bg-primary",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          "disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:[--input:--theme(--color-destructive-input)] aria-invalid:focus-visible:outline-destructive-ring",
        )}
        {...props}
      />
      <span
        data-slot="checkbox-indicator"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center text-primary-foreground opacity-0 peer-checked:opacity-100 [&_svg]:size-3"
      >
        {icon ?? (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20 6 9 17l-5-5" />
          </svg>
        )}
      </span>
    </span>
  );
}
