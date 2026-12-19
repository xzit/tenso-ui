import type { Metadata } from "next";
import { ThemeBootScript, ThemeBridge } from "~/components/preview/theme-bridge";
import "./preview.css";

export const metadata: Metadata = {
  robots: { index: false },
};

export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  return (
    // The boot script sets the dark class and a pending flag on <html> before React hydrates.
    <html lang="en" suppressHydrationWarning>
      <head>
        <ThemeBootScript />
      </head>
      <body>
        {children}
        <ThemeBridge />
      </body>
    </html>
  );
}
