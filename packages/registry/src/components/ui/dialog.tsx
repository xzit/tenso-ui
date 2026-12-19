"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

const DialogContext = React.createContext<React.RefObject<HTMLDialogElement | null> | null>(null);

function useDialogRef() {
  const ref = React.use(DialogContext);
  if (!ref) throw new Error("Dialog parts must be used inside <Dialog>");
  return ref;
}

/**
 * Opens the dialog, then marks it `data-open` after a forced style flush so its
 * transition starts from the closed styles. Toggling an attribute works in every
 * browser, unlike `@starting-style`, which Safari skips on some opens.
 */
function openDialog(dialog: HTMLDialogElement) {
  if (dialog.open) return;
  dialog.showModal();
  dialog.getBoundingClientRect();
  dialog.setAttribute("data-open", "");
}

/** Plays the closing transition, then closes the dialog. Closes at once when nothing animates. */
function closeDialog(dialog: HTMLDialogElement) {
  if (!dialog.open || !dialog.hasAttribute("data-open")) return;
  dialog.removeAttribute("data-open");
  dialog.getBoundingClientRect();
  const done = () => {
    if (!dialog.hasAttribute("data-open")) dialog.close();
  };
  Promise.all(dialog.getAnimations().map((animation) => animation.finished)).then(done, done);
}

export function Dialog({ children }: { children: React.ReactNode }) {
  const ref = React.useRef<HTMLDialogElement>(null);
  return <DialogContext value={ref}>{children}</DialogContext>;
}

export function DialogTrigger({ onClick, type = "button", ...props }: React.ComponentProps<"button">) {
  const ref = useDialogRef();
  return (
    <button
      data-slot="dialog-trigger"
      type={type}
      aria-haspopup="dialog"
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented && ref.current) openDialog(ref.current);
      }}
      {...props}
    />
  );
}

export function DialogClose({ onClick, type = "button", ...props }: React.ComponentProps<"button">) {
  const ref = useDialogRef();
  return (
    <button
      data-slot="dialog-close"
      type={type}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented && ref.current) closeDialog(ref.current);
      }}
      {...props}
    />
  );
}

// Each side also sets where the dialog enters from: a box scales up, a sheet slides in.
const sides = {
  center: "m-auto w-[calc(100%-2rem)] max-w-lg rounded-lg scale-97 data-open:scale-100",
  right: "my-0 ms-auto me-0 h-dvh max-h-none w-80 max-w-[85vw] border-s translate-x-full data-open:translate-x-0",
  left: "my-0 ms-0 me-auto h-dvh max-h-none w-80 max-w-[85vw] border-e -translate-x-full data-open:translate-x-0",
};

export type DialogSide = keyof typeof sides;

export interface DialogContentStyleProps {
  /**
   * `center` opens a box in the middle. `right` and `left` open a full-height sheet on that side.
   * @defaultValue "center"
   */
  side?: DialogSide;
}

export function DialogContent({
  side = "center",
  className,
  children,
  onClick,
  onCancel,
  onClose,
  ...props
}: React.ComponentProps<"dialog"> & DialogContentStyleProps) {
  const ref = useDialogRef();
  return (
    <dialog
      ref={ref}
      data-slot="dialog-content"
      data-side={side}
      onClick={(event) => {
        onClick?.(event);
        const target = event.target as HTMLElement;
        if (target === event.currentTarget || target.closest("a[href]")) closeDialog(event.currentTarget);
      }}
      onCancel={(event) => {
        onCancel?.(event);
        if (event.defaultPrevented) return;
        // Escape plays the closing transition too.
        event.preventDefault();
        closeDialog(event.currentTarget);
      }}
      onClose={(event) => {
        onClose?.(event);
        event.currentTarget.removeAttribute("data-open");
      }}
      className={cn(
        "border-border bg-background p-0 text-foreground",
        // Transitions between the closed styles and data-open, no animation package.
        "opacity-0 transition-[opacity,scale,translate] duration-200 ease-out data-open:opacity-100",
        "backdrop:bg-transparent backdrop:transition-[background-color] backdrop:duration-200 data-open:backdrop:bg-overlay",
        "motion-reduce:transition-none motion-reduce:backdrop:transition-none",
        side === "center" && "border",
        sides[side],
        className,
      )}
      {...props}
    >
      <div className="flex h-full flex-col gap-4 p-6">{children}</div>
    </dialog>
  );
}

export function DialogTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return (
    <h2
      data-slot="dialog-title"
      className={cn("font-heading text-lg font-(--heading-weight) tracking-(--heading-tracking)", className)}
      {...props}
    />
  );
}

export function DialogDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="dialog-description" className={cn("text-sm text-muted-foreground", className)} {...props} />;
}
