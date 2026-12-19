import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Full-width editor area under the site's top bar: side panels and the canvas
 * in a row, and below them the tab bar that replaces the side panels on
 * smaller screens (see `MobilePanels`).
 */
export function EditorShell({ children, mobile }: { children: ReactNode; mobile?: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col border-t">
      <div className="flex min-h-0 flex-1 overflow-hidden">{children}</div>
      {mobile}
    </div>
  );
}

/** A scrollable side panel of an editor. Hidden below `md` unless a class says otherwise. */
export function EditorPanel({
  children,
  side = "left",
  className,
  label,
}: {
  children: ReactNode;
  side?: "left" | "right";
  className?: string;
  label: string;
}) {
  return (
    <aside
      aria-label={label}
      className={cn(
        "flex w-72 shrink-0 flex-col overflow-y-auto bg-fd-background max-md:hidden",
        side === "left" ? "border-e" : "border-s",
        className,
      )}
    >
      {children}
    </aside>
  );
}

export function EditorMain({ children }: { children: ReactNode }) {
  return <div className="flex min-w-0 flex-1 flex-col">{children}</div>;
}

/** Shown while the editor, which runs in the browser only, loads. */
export function EditorFallback({ label }: { label: string }) {
  return (
    <EditorShell>
      <div className="flex flex-1 items-center justify-center text-sm text-fd-muted-foreground">Loading {label}…</div>
    </EditorShell>
  );
}
