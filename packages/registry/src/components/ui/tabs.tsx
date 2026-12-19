"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface TabsContextValue {
  value: string;
  setValue: (value: string) => void;
  baseId: string;
}

const TabsContext = React.createContext<TabsContextValue | null>(null);

function useTabs() {
  const context = React.use(TabsContext);
  if (!context) throw new Error("Tabs parts must be used inside <Tabs>");
  return context;
}

export interface TabsOwnProps {
  /** Tab open on first render, by the `value` of its trigger. */
  defaultValue: string;
  /** Tab that is open, for a controlled component. Use with `onValueChange`. */
  value?: string;
  /** Called with the `value` of the tab the reader picks. */
  onValueChange?: (value: string) => void;
}

export function Tabs({
  defaultValue,
  value: controlledValue,
  onValueChange,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "defaultValue"> & TabsOwnProps) {
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue);
  const value = controlledValue ?? uncontrolledValue;
  const baseId = React.useId();
  const setValue = React.useCallback(
    (next: string) => {
      setUncontrolledValue(next);
      onValueChange?.(next);
    },
    [onValueChange],
  );
  return (
    <TabsContext value={{ value, setValue, baseId }}>
      <div data-slot="tabs" className={cn("flex flex-col gap-4", className)} {...props} />
    </TabsContext>
  );
}

const listVariants = {
  pills: "inline-flex w-fit items-center gap-1 rounded-lg bg-muted p-1",
  underline: "flex w-full items-center gap-6 border-b border-border",
};

export type TabsListVariant = keyof typeof listVariants;

export interface TabsListStyleProps {
  /**
   * `pills` puts the triggers on a muted track. `underline` draws a line under the open tab.
   * @defaultValue "pills"
   */
  variant?: TabsListVariant;
}

export function TabsList({
  variant = "pills",
  className,
  onKeyDown,
  ...props
}: React.ComponentProps<"div"> & TabsListStyleProps) {
  return (
    <div
      data-slot="tabs-list"
      data-variant={variant}
      role="tablist"
      className={cn("group/tabs-list overflow-x-auto", listVariants[variant], className)}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented) return;
        const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]:not(:disabled)'));
        const current = tabs.indexOf(document.activeElement as HTMLButtonElement);
        if (current === -1) return;
        const next = {
          ArrowRight: (current + 1) % tabs.length,
          ArrowLeft: (current - 1 + tabs.length) % tabs.length,
          Home: 0,
          End: tabs.length - 1,
        }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        tabs[next]?.focus();
        tabs[next]?.click();
      }}
      {...props}
    />
  );
}

export interface TabsTriggerOwnProps {
  /** Names the tab. Its panel is the `TabsContent` with the same `value`. */
  value: string;
}

export function TabsTrigger({
  value,
  className,
  onClick,
  type = "button",
  ...props
}: React.ComponentProps<"button"> & TabsTriggerOwnProps) {
  const tabs = useTabs();
  const selected = tabs.value === value;
  return (
    <button
      data-slot="tabs-trigger"
      data-state={selected ? "active" : "inactive"}
      type={type}
      role="tab"
      id={`${tabs.baseId}-tab-${value}`}
      aria-selected={selected}
      aria-controls={`${tabs.baseId}-panel-${value}`}
      tabIndex={selected ? 0 : -1}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) tabs.setValue(value);
      }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground",
        "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4",
        "group-data-[variant=pills]/tabs-list:h-8 group-data-[variant=pills]/tabs-list:rounded-md group-data-[variant=pills]/tabs-list:px-3",
        "group-data-[variant=pills]/tabs-list:aria-selected:bg-background group-data-[variant=pills]/tabs-list:aria-selected:shadow-(--surface-shadow)",
        "group-data-[variant=underline]/tabs-list:-mb-px group-data-[variant=underline]/tabs-list:h-10 group-data-[variant=underline]/tabs-list:border-b-2 group-data-[variant=underline]/tabs-list:border-transparent",
        "group-data-[variant=underline]/tabs-list:aria-selected:border-primary",
        "aria-selected:text-foreground",
        className,
      )}
      {...props}
    />
  );
}

export interface TabsContentOwnProps {
  /** The `value` of the trigger that opens this panel. */
  value: string;
}

export function TabsContent({ value, className, ...props }: React.ComponentProps<"div"> & TabsContentOwnProps) {
  const tabs = useTabs();
  const selected = tabs.value === value;
  return (
    <div
      data-slot="tabs-content"
      data-state={selected ? "active" : "inactive"}
      role="tabpanel"
      id={`${tabs.baseId}-panel-${value}`}
      aria-labelledby={`${tabs.baseId}-tab-${value}`}
      hidden={!selected}
      tabIndex={0}
      className={cn(
        "text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      )}
      {...props}
    />
  );
}
