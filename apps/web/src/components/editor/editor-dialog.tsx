"use client";

import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { dialogBackdropClasses, dialogPopupClasses, smallButton } from "./controls";

/**
 * A Base UI Dialog opened by its own trigger button, styled like Fumadocs' dialogs.
 * Escape, the close button or a click on the backdrop closes it. `children` gets
 * `close` for actions that end the dialog.
 */
export function EditorDialog({
  trigger,
  triggerClassName = smallButton,
  title,
  description,
  wide,
  children,
}: {
  trigger: ReactNode;
  triggerClassName?: string;
  title: string;
  description?: string;
  /** 56rem instead of 40rem, for grids of cards. */
  wide?: boolean;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className={triggerClassName}>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className={dialogBackdropClasses} />
        <Dialog.Popup
          className={cn(
            dialogPopupClasses,
            wide ? "w-[min(56rem,calc(100vw-2rem))]" : "w-[min(40rem,calc(100vw-2rem))]",
          )}
        >
          <div className="flex min-h-0 flex-col gap-4 overflow-y-auto p-5">
            <div className="flex items-start gap-4">
              <div className="flex flex-1 flex-col gap-1">
                <Dialog.Title className="text-base font-semibold">{title}</Dialog.Title>
                {description && (
                  <Dialog.Description className="text-sm text-fd-muted-foreground">{description}</Dialog.Description>
                )}
              </div>
              <Dialog.Close aria-label="Close" className={smallButton}>
                <X />
              </Dialog.Close>
            </div>
            {children(close)}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
