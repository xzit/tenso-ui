import * as React from "react";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface HelpfulLink {
  /** Text of the link. */
  label: string;
  /** Short line under the link. */
  description?: string;
  /** URL the link opens. */
  href: string;
}

export interface NotFound2Props {
  /**
   * Small text above the heading. Pass an empty string to hide it.
   * @defaultValue "Error 404"
   */
  code?: string;
  /**
   * Heading of the page.
   * @defaultValue "This page doesn't exist"
   */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /**
   * URL the search form sends its `q` field to, with GET. `false` hides the form.
   * @defaultValue "/search"
   */
  searchAction?: string | false;
  /**
   * Placeholder of the search field, also its accessible name.
   * @defaultValue "Search the site"
   */
  searchPlaceholder?: string;
  /**
   * Label of the search button.
   * @defaultValue "Search"
   */
  searchButtonLabel?: string;
  /** Pages people often look for. Each link is described below. Shows sample links when left out. Pass an empty list to hide them. */
  links?: HelpfulLink[];
  /** Arrow after each link. Pass your own SVG or icon component, or `null` for none. */
  arrowIcon?: React.ReactNode;
  /** Classes added to the section. */
  className?: string;
}

const sampleLinks: HelpfulLink[] = [
  { label: "Home", description: "Start again from the main page.", href: "/" },
  { label: "Blog", description: "Read the latest articles and news.", href: "#" },
  { label: "Help center", description: "Find answers to common questions.", href: "#" },
  { label: "Contact", description: "Talk to someone on our team.", href: "#" },
];

const defaultArrowIcon = (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="size-4 shrink-0"
  >
    <path d="m9 18 6-6-6-6" />
  </svg>
);

export function NotFound2({
  code = "Error 404",
  title = "This page doesn't exist",
  description = "The link may be broken, or the page may have moved. Try a search or pick one of these pages.",
  searchAction = "/search",
  searchPlaceholder = "Search the site",
  searchButtonLabel = "Search",
  links = sampleLinks,
  arrowIcon = defaultArrowIcon,
  className,
}: NotFound2Props) {
  return (
    <section data-slot="not-found" className={cn("w-full flex-1 bg-background py-24 md:py-32", className)}>
      <Container size="md" className="flex flex-col gap-10">
        <div className="flex flex-col gap-4">
          {code && <p className="text-sm font-medium text-muted-foreground">{code}</p>}
          <Heading as="h1" size="display" className="text-balance">
            {title}
          </Heading>
          {description && <p className="max-w-xl text-muted-foreground">{description}</p>}
        </div>
        {searchAction !== false && (
          <form action={searchAction} method="get" role="search" className="flex max-w-xl flex-col gap-3 sm:flex-row">
            <Input type="search" name="q" required placeholder={searchPlaceholder} aria-label={searchPlaceholder} />
            <Button type="submit" variant="outline">
              {searchButtonLabel}
            </Button>
          </form>
        )}
        {links.length > 0 && (
          <ul className="flex flex-col divide-y divide-border border-y border-border">
            {links.map((link) => (
              <li key={link.href + link.label}>
                <a href={link.href} className="group flex items-center justify-between gap-4 py-4">
                  <span className="flex flex-col gap-0.5">
                    <span className="font-medium text-foreground group-hover:underline">{link.label}</span>
                    {link.description && <span className="text-sm text-muted-foreground">{link.description}</span>}
                  </span>
                  {arrowIcon && (
                    <span className="text-muted-foreground transition-colors group-hover:text-foreground">
                      {arrowIcon}
                    </span>
                  )}
                </a>
              </li>
            ))}
          </ul>
        )}
      </Container>
    </section>
  );
}
