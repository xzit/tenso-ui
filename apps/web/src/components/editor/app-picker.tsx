"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { siAstro, siNextdotjs, siReactrouter, siTanstack, siVite, type SimpleIcon } from "simple-icons";
import { storedValue } from "~/lib/stored-value";

/**
 * A framework `tenso create --app` takes, by the name people type: the
 * single-page app is "vite" here and "spa" in wireframe.json. "astro-native" is
 * Astro with `--ui astro`.
 */
export type CreateApp = "next" | "react-router" | "tanstack" | "vite" | "astro" | "astro-native";

interface AppOption {
  value: CreateApp;
  title: string;
  detail: string;
  icon: SimpleIcon;
}

export const APP_OPTIONS: AppOption[] = [
  { value: "next", title: "Next.js", detail: "App Router", icon: siNextdotjs },
  { value: "react-router", title: "React Router", detail: "Framework mode", icon: siReactrouter },
  { value: "tanstack", title: "TanStack Start", detail: "Typed routes, SSR", icon: siTanstack },
  { value: "vite", title: "Vite", detail: "SPA, no router", icon: siVite },
  { value: "astro", title: "Astro", detail: "With React", icon: siAstro },
  { value: "astro-native", title: "Astro", detail: "Native, experimental", icon: siAstro },
];

const storedApp = storedValue<CreateApp>({
  key: "tenso-ui:builder-app",
  parse: (raw) => APP_OPTIONS.find((option) => option.value === raw)?.value ?? "next",
  serialize: (value) => value,
  serverValue: "next",
});

/** The framework picked for `tenso create`, remembered between visits and tabs. */
export function useCreateApp(): [CreateApp, (app: CreateApp) => void] {
  return [storedApp.useValue(), storedApp.set];
}

/** Framework cards for the New project command: a Base UI RadioGroup, moved through with the arrow keys. */
export function AppPicker({ value, onChange }: { value: CreateApp; onChange: (app: CreateApp) => void }) {
  return (
    <RadioGroup
      aria-label="Framework"
      value={value}
      onValueChange={(next) => onChange(next as CreateApp)}
      className="grid grid-cols-2 gap-2 sm:grid-cols-3"
    >
      {APP_OPTIONS.map((option) => (
        <Radio.Root
          key={option.value}
          value={option.value}
          className="flex cursor-default flex-col items-start gap-2 rounded-lg border p-3 text-left text-fd-muted-foreground transition-colors outline-none hover:bg-fd-accent/50 focus-visible:ring-2 focus-visible:ring-fd-ring data-checked:border-fd-primary data-checked:bg-fd-accent data-checked:text-fd-accent-foreground"
        >
          <svg role="img" aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-current">
            <path d={option.icon.path} />
          </svg>
          <span className="flex flex-col gap-0.5">
            <span className="text-sm font-medium text-fd-foreground">{option.title}</span>
            <span className="text-xs">{option.detail}</span>
          </span>
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}
