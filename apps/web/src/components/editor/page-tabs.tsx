"use client";

import { Field } from "@base-ui/react/field";
import { Popover } from "@base-ui/react/popover";
import { Tabs } from "@base-ui/react/tabs";
import { Tooltip } from "@base-ui/react/tooltip";
import { File, Plus, X } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { cn } from "@/lib/utils";
import { routeError, type Project } from "~/lib/project";
import { ConfirmDialog } from "./confirm-dialog";
import { fieldClasses, popoverPopupClasses, smallButton } from "./controls";
import { useTabScroller } from "./use-tab-scroller";
import { Tip } from "~/components/tip";

/** Row of page tabs: scrolls sideways with no scrollbar, and its edges fade while there is more to scroll. */
const tabListClasses = "flex min-w-0 overflow-x-auto scrollbar-hidden scroll-edge-fade";

/** Shared look of a page tab: as tall as the toolbar, with a file icon, like an editor tab. */
const tabClasses =
  "relative flex h-12 shrink-0 items-center gap-2 border-e px-3 font-mono text-sm text-fd-muted-foreground transition-colors hover:text-fd-foreground";
const activeTabClasses =
  "bg-fd-muted/50 text-fd-foreground before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:bg-fd-primary";

/**
 * Tabs that pick which page the canvas shows, as Base UI Tabs: the arrow keys move
 * between them and Enter or Space opens one. /themes uses them on their own.
 */
export function RouteTabs({
  routes,
  route,
  onSelect,
}: {
  routes: string[];
  route: string;
  onSelect: (route: string) => void;
}) {
  const listRef = useTabScroller<HTMLDivElement>(route);
  return (
    <Tabs.Root value={route} onValueChange={(next) => onSelect(next as string)} className="min-w-0">
      <Tabs.List ref={listRef} aria-label="Pages" className={tabListClasses}>
        {routes.map((entry) => (
          <Tabs.Tab
            key={entry}
            value={entry}
            className={(state) =>
              cn(
                tabClasses,
                "outline-none focus-visible:ring-2 focus-visible:ring-fd-ring focus-visible:ring-inset",
                state.active && activeTabClasses,
              )
            }
          >
            <File aria-hidden className="size-4 shrink-0" />
            {entry}
          </Tabs.Tab>
        ))}
      </Tabs.List>
    </Tabs.Root>
  );
}

/**
 * Page tabs of /builder, as Base UI Tabs. Double-click a tab (or press F2) to rename
 * its page, × removes it (after a confirmation) and + adds a page. The arrow keys move
 * between the tabs; each × stays in the Tab order.
 */
export function PageTabs({
  project,
  route,
  onSelect,
  onAdd,
  onRename,
  onRemove,
}: {
  project: Project;
  route: string;
  onSelect: (route: string) => void;
  onAdd: (route: string) => void;
  onRename: (from: string, to: string) => void;
  onRemove: (route: string) => void;
}) {
  const routes = project.pages.map((page) => page.route);
  const [removing, setRemoving] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const listRef = useTabScroller<HTMLDivElement>(route);
  return (
    <Tabs.Root value={route} onValueChange={(next) => onSelect(next as string)} className="flex min-w-0 items-center">
      <Tabs.List ref={listRef} aria-label="Pages" className={tabListClasses}>
        {routes.map((entry) =>
          entry === renaming ? (
            <RenameField
              key={entry}
              route={entry}
              taken={routes.filter((other) => other !== entry)}
              onDone={(next) => {
                setRenaming(null);
                if (next && next !== entry) onRename(entry, next);
              }}
            />
          ) : (
            <div
              key={entry}
              // The × brings its own space, so the padding after it shrinks to match a plain tab.
              className={cn(
                tabClasses,
                "group gap-1",
                routes.length > 1 && "pe-1.5",
                entry === route && activeTabClasses,
              )}
            >
              <Tip label="Double-click or F2 to rename" side="bottom">
                <Tabs.Tab
                  value={entry}
                  onDoubleClick={() => setRenaming(entry)}
                  onKeyDown={(event) => {
                    if (event.key === "F2") setRenaming(entry);
                  }}
                  className="flex h-full items-center gap-2 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-fd-ring"
                >
                  <File aria-hidden className="size-4 shrink-0" />
                  {entry}
                </Tabs.Tab>
              </Tip>
              {routes.length > 1 && (
                <Tip label="Remove page" side="bottom">
                  <button
                    type="button"
                    aria-label={`Remove page ${entry}`}
                    onClick={() => setRemoving(entry)}
                    className={cn(
                      "flex size-6 items-center justify-center rounded-sm text-fd-muted-foreground hover:bg-fd-accent hover:text-fd-accent-foreground focus-visible:opacity-100",
                      entry === route ? "opacity-100" : "opacity-0 group-hover:opacity-100",
                    )}
                  >
                    <X className="size-3.5" />
                  </button>
                </Tip>
              )}
            </div>
          ),
        )}
      </Tabs.List>
      <div className="px-2">
        <AddPage taken={routes} onSubmit={onAdd} />
      </div>
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open) setRemoving(null);
        }}
        title={`Remove the page ${removing ?? ""}?`}
        description="Its blocks go with it."
        confirmLabel="Remove page"
        onConfirm={() => {
          if (removing) onRemove(removing);
        }}
      />
    </Tabs.Root>
  );
}

function errorFor(route: string, taken: string[]) {
  return routeError(route) ?? (taken.includes(route) ? "There's already a page at that route." : null);
}

/**
 * The tab turned into a field. Enter or leaving the field renames; Escape cancels.
 * While the route is invalid, its error shows under the field in a Base UI Tooltip
 * (held open, so it needs no hover) as the Field's error, linked to the input.
 */
function RenameField({
  route,
  taken,
  onDone,
}: {
  route: string;
  taken: string[];
  onDone: (route: string | null) => void;
}) {
  const [value, setValue] = useState(route);
  // Enter and Escape unmount the field, so its blur must not report a second time.
  const done = useRef(false);
  const next = value.trim();
  const error = errorFor(next, taken);
  function finish(result: string | null) {
    if (done.current) return;
    done.current = true;
    onDone(result);
  }
  return (
    <Field.Root invalid={Boolean(error)} className={cn(tabClasses, activeTabClasses, "px-2")}>
      <File aria-hidden className="size-4 shrink-0" />
      <Tooltip.Root open={Boolean(error)}>
        <Tooltip.Trigger
          render={
            <Field.Control
              autoFocus
              spellCheck={false}
              aria-label={`Rename page ${route}`}
              value={value}
              size={Math.max(value.length, 4)}
              onFocus={(event) => event.currentTarget.select()}
              onChange={(event) => setValue(event.currentTarget.value)}
              onBlur={() => finish(error ? null : next)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !error) finish(next);
                if (event.key === "Escape") finish(null);
              }}
              className="h-7 rounded-sm border bg-fd-background px-1.5 font-mono text-base outline-none sm:text-sm focus-visible:ring-2 focus-visible:ring-fd-ring data-invalid:border-red-600 data-invalid:ring-red-600"
            />
          }
        />
        <Tooltip.Portal>
          <Tooltip.Positioner side="bottom" align="start" sideOffset={6} className="z-50">
            <Tooltip.Popup className="max-w-64 rounded-md border bg-fd-popover px-2 py-1 text-xs text-red-600 shadow-md">
              <Field.Error match>{error}</Field.Error>
            </Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Field.Root>
  );
}

/** + button with a small form for the new page's route. */
function AddPage({ taken, onSubmit }: { taken: string[]; onSubmit: (route: string) => void }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("/");
  const route = value.trim();
  const error = errorFor(route, taken);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (error) return;
    onSubmit(route);
    setOpen(false);
  }

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setValue("/");
      }}
    >
      <Tip label="Add page" side="bottom">
        <Popover.Trigger aria-label="Add page" className={cn(smallButton, "size-8 px-0")}>
          <Plus />
        </Popover.Trigger>
      </Tip>
      <Popover.Portal>
        <Popover.Positioner side="bottom" align="start" sideOffset={4} className="z-50">
          <Popover.Popup className={popoverPopupClasses}>
            <form onSubmit={submit} className="flex flex-col gap-2 p-1">
              {/* An empty route only disables Add; any other error is shown and linked to the input. */}
              <Field.Root invalid={Boolean(error) && route !== ""} className="flex flex-col gap-1 text-xs">
                <Field.Label className="text-fd-muted-foreground">Route</Field.Label>
                <Field.Control
                  autoFocus
                  spellCheck={false}
                  value={value}
                  onChange={(event) => setValue(event.currentTarget.value)}
                  className={cn(fieldClasses, "font-mono data-invalid:border-red-600")}
                />
                <Field.Error match={Boolean(error) && route !== ""} className="text-xs text-red-600">
                  {error}
                </Field.Error>
              </Field.Root>
              <button type="submit" disabled={Boolean(error)} className={cn(smallButton, "self-end")}>
                Add
              </button>
            </form>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
