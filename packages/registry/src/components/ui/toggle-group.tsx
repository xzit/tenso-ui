"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface ToggleGroupContextValue {
  name: string;
  value?: string;
  defaultValue?: string;
  disabled?: boolean;
  onValueChange?: (value: string) => void;
}

const ToggleGroupContext = React.createContext<ToggleGroupContextValue | null>(null);

function useToggleGroup() {
  const context = React.use(ToggleGroupContext);
  if (!context) throw new Error("ToggleGroupItem must be used inside <ToggleGroup>");
  return context;
}

export interface ToggleGroupOwnProps {
  /** Name of the radio inputs, sent with the form. */
  name: string;
  /** Item selected on first render, by its `value`. */
  defaultValue?: string;
  /** Item that is selected, for a controlled component. Use with `onValueChange`. */
  value?: string;
  /** Called with the `value` of the item the reader picks. */
  onValueChange?: (value: string) => void;
  /** Disables every item. */
  disabled?: boolean;
}

/**
 * A row of buttons where one is selected, built on native radio inputs that share `name`,
 * so the choice is sent with a form. Put it in a `<fieldset>` with a `<legend>` to name the group.
 */
export function ToggleGroup({
  name,
  defaultValue,
  value,
  onValueChange,
  disabled,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "defaultValue"> & ToggleGroupOwnProps) {
  return (
    <ToggleGroupContext value={{ name, defaultValue, value, onValueChange, disabled }}>
      <div data-slot="toggle-group" className={cn("flex flex-wrap gap-2", className)} {...props} />
    </ToggleGroupContext>
  );
}

export interface ToggleGroupItemOwnProps {
  /** Value sent with the form when this item is selected. */
  value: string;
  /** Disables this item. */
  disabled?: boolean;
}

export function ToggleGroupItem({
  value,
  disabled,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"label">, "htmlFor"> & ToggleGroupItemOwnProps) {
  const group = useToggleGroup();
  const checked =
    group.value !== undefined ? { checked: group.value === value } : { defaultChecked: group.defaultValue === value };
  return (
    <label
      data-slot="toggle-group-item"
      className={cn(
        "relative inline-flex h-10 min-w-10 cursor-pointer items-center justify-center gap-2 rounded-control px-4 text-sm whitespace-nowrap text-foreground transition-colors select-none",
        "border-(length:--border-width-control) border-input bg-background hover:bg-muted [&_svg]:size-4 [&_svg]:shrink-0",
        "has-checked:border-primary has-checked:ring-1 has-checked:ring-primary",
        "has-focus-visible:outline-2 has-focus-visible:-outline-offset-1 has-focus-visible:outline-ring",
        "has-disabled:pointer-events-none has-disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <input
        data-slot="toggle-group-input"
        type="radio"
        name={group.name}
        value={value}
        disabled={disabled ?? group.disabled}
        className="sr-only"
        onChange={(event) => {
          if (event.target.checked) group.onValueChange?.(value);
        }}
        {...checked}
      />
      {children}
    </label>
  );
}
