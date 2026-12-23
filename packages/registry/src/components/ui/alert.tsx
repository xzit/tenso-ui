import * as React from "react";
import { cn } from "@/lib/utils";

const variants = {
  default: "border-border bg-surface text-foreground shadow-(--surface-shadow)",
  destructive:
    "border-transparent bg-destructive-muted text-destructive-muted-foreground *:data-[slot=alert-description]:text-destructive-muted-foreground",
};

export type AlertVariant = keyof typeof variants;

export interface AlertStyleProps {
  /**
   * `destructive` is for errors. Screen readers say it as soon as it appears, with `role="alert"`.
   * @defaultValue "default"
   */
  variant?: AlertVariant;
}

/** A message for the reader. An `<svg>` right inside it goes at the start, in line with the text. */
export function Alert({ variant = "default", className, ...props }: React.ComponentProps<"div"> & AlertStyleProps) {
  return (
    <div
      data-slot="alert"
      data-variant={variant}
      role={variant === "destructive" ? "alert" : undefined}
      className={cn(
        "grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-baseline rounded-lg border px-4 py-3 text-sm",
        "[&>svg]:col-start-1 [&>svg]:row-start-1 [&>svg]:me-3 [&>svg]:size-4 [&>svg]:translate-y-0.75",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}

export function AlertTitle({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="alert-title" className={cn("col-start-2 font-medium", className)} {...props} />;
}

export function AlertDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        "col-start-2 wrap-break-word text-muted-foreground [&_a]:underline [&_a]:underline-offset-4",
        className,
      )}
      {...props}
    />
  );
}

/** Buttons at the end: next to the only line of text, or centered when there is a title and a description. */
export function AlertAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-action"
      className={cn(
        "col-start-3 row-start-1 ms-4 flex items-center gap-2",
        "[[data-slot=alert-title]+[data-slot=alert-description]~&]:row-end-3 [[data-slot=alert-title]+[data-slot=alert-description]~&]:self-center",
        className,
      )}
      {...props}
    />
  );
}
