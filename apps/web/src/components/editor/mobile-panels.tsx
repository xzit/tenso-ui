"use client";

import { Drawer } from "@base-ui/react/drawer";
import { X, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface MobilePanel {
  id: string;
  label: string;
  icon: LucideIcon;
  /** The panel's content. `close` hides the sheet, for actions that should show the canvas next. */
  render: (close: () => void) => ReactNode;
  /**
   * Classes for the tab, to hide it where the matching side panel is already
   * on screen: `md:hidden` for a left panel, nothing for a right one (the
   * whole bar hides from `lg` up).
   */
  className?: string;
}

/** The sheet and its backdrop end above the tab bar, which stays on screen and in reach. */
const aboveTabBar = "fixed inset-x-0 top-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-40";

/**
 * The editors' layout below `lg`: a tab bar under the canvas, one tab per side
 * panel that the screen has no room for. A tab opens its panel as a Base UI Drawer
 * over the canvas. The same tab, the close button, Escape, a tap on the canvas or a
 * swipe down closes it, and another tab switches panels. Focus stays in the sheet
 * (`trap-focus`) while the tab bar keeps taking taps, so the sheet handles taps
 * outside it itself (`disablePointerDismissal`) instead of racing the tabs.
 */
export function MobilePanels({ panels, className }: { panels: MobilePanel[]; className?: string }) {
  const [open, setOpen] = useState<string>();
  // The panel stays rendered while the sheet slides out after `open` is cleared.
  const [shown, setShown] = useState<string>();
  if (open && open !== shown) setShown(open);
  const popup = useRef<HTMLDivElement>(null);
  const active = panels.find((panel) => panel.id === shown);
  const close = () => setOpen(undefined);

  useEffect(() => {
    if (!open) return;
    // The sheet would be left open, and out of reach, once the side panels come back.
    const wide = matchMedia("(min-width: 64rem)");
    const onWide = () => wide.matches && setOpen(undefined);
    wide.addEventListener("change", onWide);
    return () => wide.removeEventListener("change", onWide);
  }, [open]);

  return (
    <div className={cn("lg:hidden", className)}>
      <Drawer.Root
        open={open !== undefined}
        onOpenChange={(next) => !next && close()}
        onOpenChangeComplete={(next) => !next && setShown(undefined)}
        modal="trap-focus"
        disablePointerDismissal
      >
        <Drawer.Portal>
          <Drawer.Backdrop data-sheet-backdrop="" onClick={close} className={cn(aboveTabBar, "bg-black/30")} />
          <Drawer.Viewport className={cn(aboveTabBar, "pointer-events-none flex flex-col justify-end")}>
            <Drawer.Popup
              ref={popup}
              data-sheet=""
              initialFocus={popup}
              className="pointer-events-auto relative flex max-h-[75%] flex-col rounded-t-xl border-t bg-fd-background text-fd-foreground shadow-lg outline-none"
            >
              {active && (
                <>
                  <div className="flex items-center justify-between border-b px-4 py-2">
                    <Drawer.Title className="text-sm font-medium">{active.label}</Drawer.Title>
                    <Drawer.Close
                      aria-label="Close"
                      className="inline-flex size-8 items-center justify-center rounded-md text-fd-muted-foreground hover:bg-fd-accent hover:text-fd-accent-foreground"
                    >
                      <X className="size-4" />
                    </Drawer.Close>
                  </div>
                  <Drawer.Content className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
                    {active.render(close)}
                  </Drawer.Content>
                </>
              )}
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      </Drawer.Root>
      <nav
        aria-label="Editor panels"
        className="relative z-50 flex h-[calc(3.5rem+env(safe-area-inset-bottom))] border-t bg-fd-background pb-[env(safe-area-inset-bottom)]"
      >
        {panels.map((panel) => (
          <button
            key={panel.id}
            type="button"
            aria-expanded={panel.id === open}
            onClick={() => setOpen(panel.id === open ? undefined : panel.id)}
            className={cn(
              "flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] text-fd-muted-foreground",
              panel.id === open && "text-fd-primary",
              panel.className,
            )}
          >
            <panel.icon className="size-5" />
            {panel.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
