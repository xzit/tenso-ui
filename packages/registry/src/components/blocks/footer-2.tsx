import * as React from "react";
import { Container } from "@/components/ui/container";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export interface SocialLink {
  /** Name of the network, used as the link's accessible name. */
  label: string;
  /** URL of the profile. */
  href: string;
  /** Icon of the network. Pass your own SVG or icon component. Shows a dashed circle when left out. */
  icon?: React.ReactNode;
}

export interface Footer2Props {
  /** Logo shown at the start. Shows a text placeholder when left out. */
  logo?: React.ReactNode;
  /** Where the logo links to. Defaults to the home page. */
  logoHref?: string;
  /** Links in the middle row, each with a `label` and an `href`. Shows sample links when left out. */
  links?: { label: string; href: string }[];
  /** Social links. Each link is described below. Shows sample links when left out. */
  social?: SocialLink[];
  /** Legal links in the bottom row. Shows privacy and terms links when left out. */
  legal?: { label: string; href: string }[];
  /** Copyright line in the bottom row. Shows sample text when left out. */
  copyright?: string;
  /** Classes added to the footer. */
  className?: string;
}

/** Stands in for a network's icon: a dashed circle, drawn like an icon so it takes the link's color. */
function SocialPlaceholder() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
    >
      <circle cx="12" cy="12" r="9" strokeDasharray="3.5 3.5" />
    </svg>
  );
}

export function Footer2({
  logo = <span className="font-heading text-lg font-(--heading-weight) tracking-(--heading-tracking)">Logo</span>,
  logoHref = "/",
  links = ["Link one", "Link two", "Link three", "Link four", "Link five"].map((label) => ({ label, href: "#" })),
  social = ["Facebook", "Instagram", "X", "LinkedIn", "YouTube"].map((label) => ({ label, href: "#" })),
  legal = [
    { label: "Privacy policy", href: "#" },
    { label: "Terms of service", href: "#" },
  ],
  copyright = "© Company. All rights reserved.",
  className,
}: Footer2Props) {
  return (
    <footer data-slot="footer" className={cn("w-full border-t border-border bg-background py-12", className)}>
      <Container className="flex flex-col gap-8">
        <div className="flex flex-col items-center justify-between gap-8 md:flex-row">
          <a href={logoHref} className="text-foreground">
            {logo}
          </a>
          <nav aria-label="Footer">
            <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2">
              {links.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="text-sm font-medium text-foreground hover:underline underline-offset-4"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <ul className="flex gap-3">
            {social.map((item) => (
              <li key={item.label}>
                <a
                  href={item.href}
                  aria-label={item.label}
                  title={item.label}
                  className="flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  {item.icon ?? <SocialPlaceholder />}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <Separator />
        <div className="flex flex-col items-center gap-4 text-sm text-muted-foreground md:flex-row md:justify-center md:gap-6">
          <p>{copyright}</p>
          <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2">
            {legal.map((link) => (
              <li key={link.label}>
                <a href={link.href} className="underline-offset-4 hover:underline">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </footer>
  );
}
