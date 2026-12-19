"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";
import { useRef } from "react";
import { cn } from "@/lib/utils";
import { dialogBackdropClasses, dialogPopupClasses, primaryButton, smallButton } from "./controls";

/**
 * A Base UI AlertDialog that asks before a step that replaces or removes work, styled
 * like Fumadocs' dialogs. Escape or Cancel closes it; a click on the backdrop does not,
 * so the choice is always explicit. Cancel has focus when it opens.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  confirmLabel: string;
  onConfirm: () => void;
}) {
  const cancel = useRef<HTMLButtonElement>(null);
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className={dialogBackdropClasses} />
        <AlertDialog.Popup initialFocus={cancel} className={cn(dialogPopupClasses, "w-[min(28rem,calc(100vw-2rem))]")}>
          <div className="flex flex-col gap-4 p-5">
            <div className="flex flex-col gap-1">
              <AlertDialog.Title className="text-base font-semibold">{title}</AlertDialog.Title>
              {description && (
                <AlertDialog.Description className="text-sm text-fd-muted-foreground">
                  {description}
                </AlertDialog.Description>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <AlertDialog.Close ref={cancel} className={smallButton}>
                Cancel
              </AlertDialog.Close>
              <button
                type="button"
                className={primaryButton}
                onClick={() => {
                  onConfirm();
                  onOpenChange(false);
                }}
              >
                {confirmLabel}
              </button>
            </div>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
