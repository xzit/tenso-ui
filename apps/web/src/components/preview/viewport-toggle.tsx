"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Monitor, Smartphone, Tablet } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Viewport } from "./preview-frame";
import { Tip } from "~/components/tip";

const options: { value: Viewport; label: string; Icon: typeof Monitor }[] = [
  { value: "desktop", label: "Desktop", Icon: Monitor },
  { value: "tablet", label: "Tablet (768px)", Icon: Tablet },
  { value: "mobile", label: "Mobile (390px)", Icon: Smartphone },
];

/** Desktop, tablet and mobile buttons for a PreviewFrame: a Base UI RadioGroup, moved through with the arrow keys. */
export function ViewportToggle({
  value,
  onChange,
  className,
}: {
  value: Viewport;
  onChange: (viewport: Viewport) => void;
  className?: string;
}) {
  return (
    <RadioGroup
      aria-label="Preview width"
      value={value}
      onValueChange={(next) => onChange(next as Viewport)}
      className={cn("inline-flex rounded-md border p-0.5", className)}
    >
      {options.map(({ value: option, label, Icon }) => (
        <Tip key={option} label={label} side="bottom">
          <Radio.Root
            value={option}
            aria-label={label}
            className="inline-flex size-7 cursor-default items-center justify-center rounded-sm text-fd-muted-foreground transition-colors outline-none hover:text-fd-accent-foreground focus-visible:ring-2 focus-visible:ring-fd-ring data-checked:bg-fd-accent data-checked:text-fd-accent-foreground"
          >
            <Icon className="size-4" />
          </Radio.Root>
        </Tip>
      ))}
    </RadioGroup>
  );
}
