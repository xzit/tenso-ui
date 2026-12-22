"use client";

import { ThemeToggle } from "@/components/ui/theme-toggle";

/** Switches this preview only: saving the choice would change the docs around it, which share the origin. */
export function ThemeToggleDemo() {
  return (
    <div className="flex justify-center">
      <ThemeToggle
        onClick={(event) => {
          event.preventDefault();
          document.documentElement.classList.toggle("dark");
        }}
      />
    </div>
  );
}
