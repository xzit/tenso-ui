"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { siAstro, siNextdotjs, siReactrouter, siTanstack, siVite, type SimpleIcon } from "simple-icons";
import { storedValue } from "~/lib/stored-value";

/**
 * A project `tenso create` can start: an app, and the component library when
 * the app takes more than one. Names the app alone when the library is its own
 * (`astro`), and adds the library otherwise (`astro-react`, later `astro-vue`).
 */
export type CreateApp = "next" | "react-router" | "tanstack" | "vite" | "astro" | "astro-react";

interface AppOption {
  value: CreateApp;
  /** Options of `tenso create`. The single-page app is "vite" here and "spa" in wireframe.json. */
  flags: string;
  title: string;
  detail: string;
  icon: SimpleIcon;
}

export const APP_OPTIONS: AppOption[] = [
  { value: "next", flags: "--app next", title: "Next.js", detail: "App Router", icon: siNextdotjs },
  {
    value: "react-router",
    flags: "--app react-router",
    title: "React Router",
    detail: "Framework mode",
    icon: siReactrouter,
  },
  {
    value: "tanstack",
    flags: "--app tanstack",
    title: "TanStack Start",
    detail: "Typed routes, SSR",
    icon: siTanstack,
  },
  { value: "vite", flags: "--app vite", title: "Vite", detail: "SPA, no router", icon: siVite },
  { value: "astro", flags: "--app astro --ui astro", title: "Astro", detail: "Native, experimental", icon: siAstro },
  {
    value: "astro-react",
    flags: "--app astro --ui react",
    title: "Astro + React",
    detail: "React islands",
    icon: siAstro,
  },
];

const storedApp = storedValue<CreateApp>({
  // Not "tenso-ui:builder-app", where "astro" meant Astro with React.
  key: "tenso-ui:builder-create",
  parse: (raw) => APP_OPTIONS.find((option) => option.value === raw)?.value ?? "next",
  serialize: (value) => value,
  serverValue: "next",
});

/** The framework picked for `tenso create`, remembered between visits and tabs. */
export function useCreateApp(): [CreateApp, (app: CreateApp) => void] {
  return [storedApp.useValue(), storedApp.set];
}

/** The `tenso create` options of a pick. */
export function createFlags(app: CreateApp): string {
  return APP_OPTIONS.find((option) => option.value === app)!.flags;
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
