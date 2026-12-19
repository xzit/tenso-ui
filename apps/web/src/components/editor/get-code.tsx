"use client";

import { Code } from "lucide-react";
import type { ReactNode } from "react";
import { primaryButton } from "./controls";
import { EditorDialog } from "./editor-dialog";

/** The Get code button of /themes and /builder: the commands and CSS in a dialog, off the panels. */
export function GetCodeButton({ description, children }: { description: string; children: ReactNode }) {
  return (
    <EditorDialog
      trigger={
        <>
          <Code />
          Get code
        </>
      }
      triggerClassName={primaryButton}
      title="Get code"
      description={description}
    >
      {() => <div className="flex min-w-0 flex-col gap-5">{children}</div>}
    </EditorDialog>
  );
}
