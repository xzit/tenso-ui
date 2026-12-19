import * as React from "react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { cn } from "@/lib/utils";

export interface HeaderLink {
  /** Text of the link. */
  label: string;
  /** URL of the link. Leave it out on the last breadcrumb, the current page. */
  href?: string;
}

export interface Header2Props {
  /** Trail of links to this page. The last one is the current page. An empty list hides it. Shows a sample trail when left out. */
  breadcrumbs?: HeaderLink[];
  /** Heading of the page. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Buttons at the end, each with a `label` and an `href`. The first one is the main button. An empty list hides them. Shows two sample buttons when left out. */
  actions?: Required<HeaderLink>[];
  /** Classes added to the header. */
  className?: string;
}

export function Header2({
  breadcrumbs = [{ label: "Home", href: "/" }, { label: "Section", href: "#" }, { label: "Page" }],
  title = "Page heading goes here",
  description = "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse varius enim in eros.",
  actions = [
    { label: "Primary action", href: "#" },
    { label: "Secondary", href: "#" },
  ],
  className,
}: Header2Props) {
  return (
    <header data-slot="header" className={cn("w-full border-b border-border bg-background py-10 md:py-14", className)}>
      <Container className="flex flex-col gap-6">
        {breadcrumbs.length > 0 && (
          <Breadcrumb>
            <BreadcrumbList>
              {breadcrumbs.map((crumb, index) => (
                <React.Fragment key={`${crumb.label}-${index}`}>
                  {index > 0 && <BreadcrumbSeparator />}
                  <BreadcrumbItem>
                    {index === breadcrumbs.length - 1 || !crumb.href ? (
                      <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink href={crumb.href}>{crumb.label}</BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                </React.Fragment>
              ))}
            </BreadcrumbList>
          </Breadcrumb>
        )}
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="flex max-w-2xl flex-col gap-3">
            <Heading as="h1" className="text-balance">
              {title}
            </Heading>
            {description && <p className="text-muted-foreground">{description}</p>}
          </div>
          {actions.length > 0 && (
            <div className="flex flex-wrap gap-3">
              {actions.map((action, index) => (
                <ButtonLink
                  key={action.href + action.label}
                  href={action.href}
                  variant={index === 0 ? "primary" : "outline"}
                >
                  {action.label}
                </ButtonLink>
              ))}
            </div>
          )}
        </div>
      </Container>
    </header>
  );
}
