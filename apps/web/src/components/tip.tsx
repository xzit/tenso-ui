"use client";

import { Tooltip } from "@base-ui/react/tooltip";
import type { ReactElement, ReactNode } from "react";

/**
 * Shares the hover delay between tips, so once one is showing, the next one opens at
 * once as the pointer moves along a row of buttons. Mounted once in the docs layout.
 */
export function TipProvider({ children }: { children: ReactNode }) {
  return (
    <Tooltip.Provider delay={500} closeDelay={0}>
      {children}
    </Tooltip.Provider>
  );
}

/**
 * A Base UI Tooltip that names an icon button on hover and keyboard focus, in place of
 * the browser's `title`. `children` is the trigger element itself (a button, a radio, a
 * menu or popover trigger); it keeps its own `aria-label`, since a tip is only a visual
 * aid and touch screens never show it.
 */
export function Tip({
  label,
  side = "top",
  children,
}: {
  label: ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  children: ReactElement;
}) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={children} />
      <Tooltip.Portal>
        <Tooltip.Positioner side={side} sideOffset={6} className="z-50">
          <Tooltip.Popup className="origin-(--transform-origin) rounded-md bg-fd-primary px-2 py-1 text-xs font-medium text-fd-primary-foreground shadow-md transition-[opacity,scale] duration-100 data-ending-style:scale-95 data-ending-style:opacity-0 data-instant:duration-0 data-starting-style:scale-95 data-starting-style:opacity-0">
            {label}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
