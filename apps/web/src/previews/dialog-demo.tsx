"use client";

import { buttonClass } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function DialogDemo() {
  return (
    <div className="flex flex-wrap justify-center gap-3">
      <Dialog>
        <DialogTrigger className={buttonClass({ variant: "outline" })}>Open dialog</DialogTrigger>
        <DialogContent>
          <DialogTitle>Dialog title</DialogTitle>
          <DialogDescription>
            Built on the native dialog element. Press Escape or click outside to close.
          </DialogDescription>
          <div className="mt-6 flex justify-end">
            <DialogClose className={buttonClass()}>Close</DialogClose>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog>
        <DialogTrigger className={buttonClass({ variant: "outline" })}>Open side sheet</DialogTrigger>
        <DialogContent side="right">
          <DialogTitle>Side sheet</DialogTitle>
          <DialogDescription>The same dialog with side="right".</DialogDescription>
        </DialogContent>
      </Dialog>
    </div>
  );
}
