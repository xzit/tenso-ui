import * as React from "react";
import { Container } from "@/components/ui/container";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export interface FooterColumn {
  /** Heading of the column. */
  title: string;
  /** Links in the column, each with a `label` and an `href`. */
  links: { label: string; href: string }[];
}

export interface Footer1Props {
  /** Logo shown at the start. Shows a text placeholder when left out. */
  logo?: React.ReactNode;
  /** Where the logo links to. Defaults to the home page. */
  logoHref?: string;
  /** Text under the logo. Shows sample text when left out. */
  tagline?: string;
  /** Columns of links. Each column is described below. Shows sample columns when left out. */
  columns?: FooterColumn[];
  /** Legal links in the bottom row. Shows privacy and terms links when left out. */
  legal?: { label: string; href: string }[];
  /** Copyright line in the bottom row. Shows sample text when left out. */
  copyright?: string;
  /** Classes added to the footer. */
  className?: string;
}

const sampleColumns: FooterColumn[] = ["Product", "Company", "Resources"].map((title) => ({
  title,
  links: ["Link one", "Link two", "Link three", "Link four"].map((label) => ({ label, href: "#" })),
}));

export function Footer1({
  logo = <span className="font-heading text-lg font-(--heading-weight) tracking-(--heading-tracking)">Logo</span>,
  logoHref = "/",
  tagline = "Short description of the company or product, one or two lines long.",
  columns = sampleColumns,
  legal = [
    { label: "Privacy policy", href: "#" },
    { label: "Terms of service", href: "#" },
  ],
  copyright = "© Company. All rights reserved.",
  className,
}: Footer1Props) {
  return (
    <footer data-slot="footer" className={cn("w-full border-t border-border bg-background py-12 md:py-16", className)}>
      <Container className="flex flex-col gap-10">
        <div className="grid gap-10 md:grid-cols-[2fr_3fr]">
          <div className="flex max-w-xs flex-col gap-4">
            <a href={logoHref} className="text-foreground">
              {logo}
            </a>
            {tagline && <p className="text-sm text-muted-foreground">{tagline}</p>}
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {columns.map((column) => (
              <nav key={column.title} aria-label={column.title} className="flex flex-col gap-3">
                <h2 className="text-sm font-semibold text-foreground">{column.title}</h2>
                <ul className="flex flex-col gap-2">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <a href={link.href} className="text-sm text-muted-foreground hover:text-foreground">
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>
        <Separator />
        <div className="flex flex-col-reverse justify-between gap-4 text-sm text-muted-foreground md:flex-row">
          <p>{copyright}</p>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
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
