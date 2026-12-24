import * as React from "react";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export interface FooterColumn {
  /** Heading of the column. */
  title: string;
  /** Links in the column, each with a `label` and an `href`. */
  links: { label: string; href: string }[];
}

export interface SocialLink {
  /** Name of the network, used as the link's accessible name. */
  label: string;
  /** URL of the profile. */
  href: string;
  /** Icon of the network. Pass your own SVG or icon component. Shows a dashed circle when left out. */
  icon?: React.ReactNode;
}

export interface FooterNewsletter {
  /** Heading of the newsletter column. */
  title: string;
  /** Text under the heading. */
  description?: string;
  /** Placeholder of the email field, also its accessible name. */
  placeholder?: string;
  /** Label of the submit button. */
  buttonLabel?: string;
  /** URL or server action the form sends its `email` field to. A URL gets a POST request. Without it the form submits to the current page. */
  action?: React.ComponentProps<"form">["action"];
  /** What is wrong with the email, from your action, such as `"This email is already subscribed."`. Shows under the field. */
  error?: string;
  /** What the field starts with. Give back what the reader wrote along with `error`, because React empties the form after a server action. */
  value?: string;
}

export interface Footer3Props {
  /** Logo shown above the columns. Shows a text placeholder when left out. */
  logo?: React.ReactNode;
  /** Where the logo links to. Defaults to the home page. */
  logoHref?: string;
  /** Columns of links. Each column is described below. Shows sample columns when left out. */
  columns?: FooterColumn[];
  /** Newsletter column on the side, described below. `false` hides it. Shows sample text when left out. */
  newsletter?: FooterNewsletter | false;
  /** Social links in the bottom row. Each link is described below. Shows sample links to X, Instagram, LinkedIn and GitHub when left out. */
  social?: SocialLink[];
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

const sampleSocial: SocialLink[] = ["X", "Instagram", "LinkedIn", "GitHub"].map((label) => ({ label, href: "#" }));

const sampleColumns: FooterColumn[] = ["Product", "Company", "Resources"].map((title) => ({
  title,
  links: ["Link one", "Link two", "Link three", "Link four"].map((label) => ({ label, href: "#" })),
}));

export function Footer3({
  logo = <span className="font-heading text-lg font-(--heading-weight) tracking-(--heading-tracking)">Logo</span>,
  logoHref = "/",
  columns = sampleColumns,
  newsletter = {
    title: "Stay in the loop",
    description: "News and updates once a month. No spam.",
    placeholder: "Enter your email",
    buttonLabel: "Subscribe",
  },
  social = sampleSocial,
  copyright = "© Company. All rights reserved.",
  className,
}: Footer3Props) {
  const placeholder = newsletter ? (newsletter.placeholder ?? "Enter your email") : "";
  return (
    <footer data-slot="footer" className={cn("w-full border-t border-border bg-background py-12 md:py-16", className)}>
      <Container className="flex flex-col gap-10">
        <a href={logoHref} className="w-fit text-foreground">
          {logo}
        </a>
        <div className={cn("grid gap-10", newsletter && "lg:grid-cols-[3fr_2fr] lg:gap-16")}>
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
          {newsletter && (
            <div className="flex flex-col gap-3">
              <h2 className="text-sm font-semibold text-foreground">{newsletter.title}</h2>
              {newsletter.description && <p className="text-sm text-muted-foreground">{newsletter.description}</p>}
              {/* A URL needs POST, or the browser puts the email in the query string. A server action posts
                  on its own, and React rejects a method next to it. */}
              <form
                action={newsletter.action}
                method={typeof newsletter.action === "string" ? "post" : undefined}
                className="flex flex-col gap-3 sm:flex-row sm:items-start"
              >
                <Field label={placeholder} hideLabel error={newsletter.error} className="flex-1">
                  <Input
                    type="email"
                    name="email"
                    required
                    autoComplete="email"
                    placeholder={placeholder}
                    defaultValue={newsletter.value}
                  />
                </Field>
                <Button type="submit">{newsletter.buttonLabel ?? "Subscribe"}</Button>
              </form>
            </div>
          )}
        </div>
        <Separator />
        <div className="flex flex-col-reverse items-center justify-between gap-4 text-sm text-muted-foreground md:flex-row">
          <p>{copyright}</p>
          {social.length > 0 && (
            <ul className="flex items-center gap-5">
              {social.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    aria-label={link.label}
                    title={link.label}
                    className="transition-colors hover:text-foreground"
                  >
                    {link.icon ?? <SocialPlaceholder />}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Container>
    </footer>
  );
}
