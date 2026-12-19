import * as React from "react";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { cn } from "@/lib/utils";

export interface Logo {
  /** Company name, used as the accessible name. */
  name: string;
  /** Logo image or SVG. Shows a sample logo when left out. */
  logo?: React.ReactNode;
  /** Makes the logo a link. */
  href?: string;
}

export interface Logos3Props {
  /** Heading next to the logos. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Logos in a grid on the side. Each logo is described below. Shows six sample logos when left out. */
  logos?: Logo[];
  /** Classes added to the section. */
  className?: string;
}

const sampleLogos: Logo[] = Array.from({ length: 6 }, (_, i) => ({ name: `Company ${i + 1}` }));

// A generic sample logo: a mark and the word "Logo" set in Inter, drawn as shapes so it doesn't follow the theme fonts.
function LogoMark({ name }: { name: string }) {
  return (
    <svg role="img" aria-label={name} viewBox="0 0 80 24" fill="currentColor" className="h-6 w-auto">
      <path
        fillRule="evenodd"
        d="M6 0h12a6 6 0 0 1 6 6v12a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6V6a6 6 0 0 1 6-6Zm6 7a5 5 0 1 0 0 10a5 5 0 0 0 0-10Z"
      />
      <path d="M33.46 19H42.5V16.8H36.07V4.45H33.46ZM49.39 19.22C52.58 19.22 54.62 16.96 54.62 13.6C54.62 10.2 52.58 7.95 49.39 7.95C46.21 7.95 44.18 10.2 44.18 13.6C44.18 16.96 46.21 19.22 49.39 19.22ZM49.39 17.16C47.62 17.16 46.77 15.58 46.77 13.59C46.77 11.58 47.62 10.01 49.39 10.01C51.17 10.01 52.04 11.58 52.04 13.59C52.04 15.58 51.17 17.16 49.39 17.16ZM61.54 23.32C64.48 23.32 66.65 21.95 66.65 19.03V8.08H64.16V9.89H64.02C63.63 9.12 62.8 7.95 60.87 7.95C58.35 7.95 56.36 9.93 56.36 13.51C56.36 17.07 58.34 18.83 60.85 18.83C62.73 18.83 63.53 17.84 63.92 17.05H64.14V19.11C64.14 20.67 63.1 21.38 61.53 21.38C59.94 21.38 59.27 20.63 58.92 20.02L56.78 20.79C57.32 22.23 58.91 23.32 61.54 23.32ZM61.56 16.83C59.86 16.83 58.95 15.5 58.95 13.49C58.95 11.51 59.84 10.04 61.56 10.04C63.24 10.04 64.15 11.42 64.15 13.49C64.15 15.58 63.22 16.83 61.56 16.83ZM74.08 19.22C77.26 19.22 79.3 16.96 79.3 13.6C79.3 10.2 77.26 7.95 74.08 7.95C70.9 7.95 68.87 10.2 68.87 13.6C68.87 16.96 70.9 19.22 74.08 19.22ZM74.08 17.16C72.31 17.16 71.45 15.58 71.45 13.59C71.45 11.58 72.31 10.01 74.08 10.01C75.86 10.01 76.73 11.58 76.73 13.59C76.73 15.58 75.86 17.16 74.08 17.16Z" />
    </svg>
  );
}

export function Logos3({
  title = "Trusted by teams that ship",
  description = "From small studios to global brands, thousands of teams build with us every day.",
  logos = sampleLogos,
  className,
}: Logos3Props) {
  return (
    <section data-slot="logos" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container className="grid items-center gap-10 lg:grid-cols-[2fr_3fr] lg:gap-16">
        <div className="flex flex-col gap-4">
          <Heading size="subtitle" className="text-balance">
            {title}
          </Heading>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        <ul className="grid grid-cols-2 gap-x-8 gap-y-8 sm:grid-cols-3">
          {logos.map((item) => {
            const mark = item.logo ?? <LogoMark name={item.name} />;
            return (
              <li key={item.name} className="flex items-center justify-center text-muted-foreground">
                {item.href ? (
                  <a href={item.href} aria-label={item.name} className="transition-colors hover:text-foreground">
                    {mark}
                  </a>
                ) : (
                  mark
                )}
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
