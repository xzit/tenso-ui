"use client";

import * as React from "react";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const iconProps = {
  "aria-hidden": true,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const defaultLightIcon = (
  <svg {...iconProps}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
  </svg>
);

const defaultDarkIcon = (
  <svg {...iconProps}>
    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
  </svg>
);

// Both icons share one place: one turns and shrinks away while the other turns in.
const iconClass = "flex transition-[rotate,scale,opacity] duration-200 ease-out motion-reduce:transition-none";

/**
 * Switches the page and saves the choice. A choice that matches the system is forgotten instead, so the page goes
 * back to following it: two states are enough, with no third "System" option.
 */
function toggleTheme() {
  const dark = document.documentElement.classList.toggle("dark");
  const system = matchMedia("(prefers-color-scheme: dark)").matches;
  try {
    if (dark === system) localStorage.removeItem("theme");
    else localStorage.setItem("theme", dark ? "dark" : "light");
  } catch {
    // Storage can be blocked; the page still switches until the next load.
  }
}

export interface ThemeToggleOwnProps {
  /** Icon shown in light mode. Pass your own SVG or icon component. */
  lightIcon?: React.ReactNode;
  /** Icon shown in dark mode. Pass your own SVG or icon component. */
  darkIcon?: React.ReactNode;
}

/**
 * Button that switches the page between light and dark mode. CSS picks the icon from the class on `<html>`, so the
 * server never needs to know the mode. Use it with `ThemeScript` in the `<head>`.
 */
export function ThemeToggle({
  lightIcon = defaultLightIcon,
  darkIcon = defaultDarkIcon,
  className,
  onClick,
  "aria-label": ariaLabel = "Toggle theme",
  type = "button",
  ...props
}: Omit<React.ComponentProps<"button">, "children"> & ThemeToggleOwnProps) {
  return (
    <button
      data-slot="theme-toggle"
      type={type}
      aria-label={ariaLabel}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) toggleTheme();
      }}
      className={buttonClass({ variant: "ghost", size: "icon", className: cn("relative", className) })}
      {...props}
    >
      <span
        data-slot="theme-toggle-light"
        className={cn(iconClass, "[html.dark_&]:-rotate-90 [html.dark_&]:scale-0 [html.dark_&]:opacity-0")}
      >
        {lightIcon}
      </span>
      <span
        data-slot="theme-toggle-dark"
        className={cn(
          iconClass,
          "absolute rotate-90 scale-0 opacity-0 [html.dark_&]:rotate-0 [html.dark_&]:scale-100 [html.dark_&]:opacity-100",
        )}
      >
        {darkIcon}
      </span>
    </button>
  );
}
