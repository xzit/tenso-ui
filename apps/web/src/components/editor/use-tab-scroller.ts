"use client";

import { useEffect, useRef } from "react";

/**
 * Behavior of a row of tabs that scrolls sideways with a hidden scrollbar: the mouse
 * wheel scrolls it sideways, and the selected tab scrolls into view whenever `active`
 * changes. Returns the ref for the scroll container.
 */
export function useTabScroller<T extends HTMLElement>(active: string) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    function onWheel(event: WheelEvent) {
      if (!element || element.scrollWidth <= element.clientWidth) return;
      // A trackpad's sideways swipe already scrolls the row.
      if (Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      event.preventDefault();
      element.scrollLeft += event.deltaY;
    }
    // Not passive, so the page doesn't scroll as well.
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, []);

  useEffect(() => {
    const element = ref.current;
    // The selected tab's own box: a /builder tab is the button inside a wrapper with its ×.
    const tab = element?.querySelector<HTMLElement>('[aria-selected="true"]');
    const box = tab?.parentElement === element ? tab : tab?.parentElement;
    if (!element || !box) return;
    // Scrolls only the row, never the page around it as scrollIntoView could.
    const row = element.getBoundingClientRect();
    const rect = box.getBoundingClientRect();
    if (rect.left < row.left) element.scrollBy({ left: rect.left - row.left, behavior: "smooth" });
    else if (rect.right > row.right) element.scrollBy({ left: rect.right - row.right, behavior: "smooth" });
  }, [active]);

  return ref;
}
