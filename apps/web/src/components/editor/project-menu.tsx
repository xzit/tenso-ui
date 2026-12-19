"use client";

import { Menu } from "@base-ui/react/menu";
import { Check, Ellipsis, Link2, RotateCcw } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { ConfirmDialog } from "./confirm-dialog";
import { pickerItemClasses, pickerPopupClasses, smallButton } from "./controls";
import { Tip } from "~/components/tip";

const itemClasses = cn(pickerItemClasses, "justify-start [&_svg]:size-4 [&_svg]:text-fd-muted-foreground");

/**
 * The ⋯ menu after Get code in /builder and /themes, a Base UI Menu: Copy link (the
 * address holds the project's theme, and on /builder its pages) and Start over, which
 * asks first.
 */
export function ProjectMenu({ onReset, resetDescription }: { onReset: () => void; resetDescription: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  return (
    <>
      <Menu.Root open={open} onOpenChange={setOpen}>
        <Tip label="More actions" side="bottom">
          <Menu.Trigger aria-label="More actions" className={cn(smallButton, "size-8 px-0")}>
            <Ellipsis />
          </Menu.Trigger>
        </Tip>
        <Menu.Portal>
          <Menu.Positioner align="end" sideOffset={4} className="z-50">
            <Menu.Popup className={cn(pickerPopupClasses, "w-48 min-w-0")}>
              <Menu.Item
                // Stays open for a moment so the confirmation shows.
                closeOnClick={false}
                className={itemClasses}
                onClick={() => {
                  void navigator.clipboard.writeText(location.href).then(() => {
                    setCopied(true);
                    setTimeout(() => {
                      setCopied(false);
                      setOpen(false);
                    }, 1000);
                  });
                }}
              >
                {copied ? <Check /> : <Link2 />}
                {copied ? "Link copied" : "Copy link"}
              </Menu.Item>
              <Menu.Item className={itemClasses} onClick={() => setConfirming(true)}>
                <RotateCcw />
                Start over
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Start over?"
        description={resetDescription}
        confirmLabel="Start over"
        onConfirm={onReset}
      />
    </>
  );
}
