"use client";

import { Moon, Sun } from "lucide-react";
import type { PreviewMode } from "~/lib/preview-protocol";
import { Tip } from "~/components/tip";

/** Light or dark for a preview only; the site keeps its own mode. */
export function ModeToggle({ value, onChange }: { value: PreviewMode; onChange: (mode: PreviewMode) => void }) {
  const next = value === "dark" ? "light" : "dark";
  return (
    <Tip label={`Preview in ${next} mode`} side="bottom">
      <button
        type="button"
        aria-label={`Preview in ${next} mode`}
        onClick={() => onChange(next)}
        className="inline-flex size-8 items-center justify-center rounded-md border text-fd-muted-foreground hover:bg-fd-accent hover:text-fd-accent-foreground"
      >
        {value === "dark" ? <Moon className="size-4" /> : <Sun className="size-4" />}
      </button>
    </Tip>
  );
}
