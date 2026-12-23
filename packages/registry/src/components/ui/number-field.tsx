"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface NumberFieldOwnProps {
  /** Icon of the button that lowers the number. Pass your own SVG or icon component. */
  decreaseIcon?: React.ReactNode;
  /** Icon of the button that raises the number. Pass your own SVG or icon component. */
  increaseIcon?: React.ReactNode;
}

const iconProps = {
  "aria-hidden": true,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
} as const;

const defaultDecreaseIcon = (
  <svg {...iconProps}>
    <path d="M5 12h14" />
  </svg>
);

const defaultIncreaseIcon = (
  <svg {...iconProps}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

/**
 * Moves the input one step, within its `min`, `max` and `step`, and tells the page as typing would: `input` for
 * React's `onChange`, then `change` for forms that listen for a finished edit.
 */
function stepInput(input: HTMLInputElement, direction: 1 | -1) {
  const before = input.value;
  if (direction === 1) input.stepUp();
  else input.stepDown();
  if (input.value === before) return;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

const buttonClasses =
  "flex h-full w-10 shrink-0 cursor-pointer items-center justify-center text-foreground hover:bg-muted active:bg-muted-hover disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4";

/**
 * Native `<input type="number">` between two buttons, for quantities, guests or seats. `className` goes to the
 * wrapper; every other prop goes to the `<input>`. The buttons stay out of the tab order, since the arrow keys
 * already step the input.
 */
export function NumberField({
  className,
  decreaseIcon = defaultDecreaseIcon,
  increaseIcon = defaultIncreaseIcon,
  value,
  defaultValue,
  min,
  max,
  disabled,
  readOnly,
  onChange,
  ref,
  ...props
}: Omit<React.ComponentProps<"input">, "type"> & NumberFieldOwnProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  // Only to disable a button at its limit: the number itself lives in the input.
  const [typed, setTyped] = React.useState(defaultValue);
  const current = value ?? typed;
  const number = current === undefined || current === "" ? undefined : Number(current);

  React.useImperativeHandle(ref, () => inputRef.current!);

  // A new default, such as a quantity the server changed, shows unless the reader has changed the number. The browser
  // alone doesn't do it for an input React created on the client.
  const lastDefault = React.useRef(defaultValue);
  React.useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    if (input.value === String(lastDefault.current ?? "")) input.value = String(defaultValue ?? "");
    lastDefault.current = defaultValue;
    setTyped(input.value);
  }, [defaultValue]);

  // A form reset (React also resets a form after its server action) changes the input without an event of its own.
  React.useEffect(() => {
    const onReset = (event: Event) => {
      const input = inputRef.current;
      if (!input || event.target !== input.form) return;
      queueMicrotask(() => setTyped(input.value));
    };
    document.addEventListener("reset", onReset);
    return () => document.removeEventListener("reset", onReset);
  }, []);

  const step = (direction: 1 | -1) => {
    if (inputRef.current) stepInput(inputRef.current, direction);
  };

  return (
    <span
      data-slot="number-field"
      className={cn(
        "inline-flex h-10 shrink-0 items-center overflow-hidden rounded-field border-(length:--border-width-control) border-field-edge border-b-field-bottom bg-field text-sm text-foreground",
        "has-[input:focus-visible]:outline-2 has-[input:focus-visible]:-outline-offset-1 has-[input:focus-visible]:outline-ring",
        "has-[input:disabled]:opacity-50 has-aria-invalid:[--input:--theme(--color-destructive-input)] has-aria-invalid:has-[input:focus-visible]:outline-destructive-ring",
        className,
      )}
    >
      <button
        data-slot="number-field-decrease"
        type="button"
        tabIndex={-1}
        aria-label="Decrease"
        disabled={disabled || readOnly || (min !== undefined && number !== undefined && number <= Number(min))}
        onClick={() => step(-1)}
        className={buttonClasses}
      >
        {decreaseIcon}
      </button>
      <input
        ref={inputRef}
        data-slot="number-field-input"
        type="number"
        inputMode="numeric"
        value={value}
        defaultValue={defaultValue}
        min={min}
        max={max}
        disabled={disabled}
        readOnly={readOnly}
        onChange={(event) => {
          setTyped(event.target.value);
          onChange?.(event);
        }}
        className="h-full w-10 min-w-0 flex-1 [appearance:textfield] bg-transparent text-center tabular-nums outline-none disabled:cursor-not-allowed [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        {...props}
      />
      <button
        data-slot="number-field-increase"
        type="button"
        tabIndex={-1}
        aria-label="Increase"
        disabled={disabled || readOnly || (max !== undefined && number !== undefined && number >= Number(max))}
        onClick={() => step(1)}
        className={buttonClasses}
      >
        {increaseIcon}
      </button>
    </span>
  );
}
