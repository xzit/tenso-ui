import * as React from "react";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Placeholder } from "@/components/ui/placeholder";
import { cn } from "@/lib/utils";

export interface NotFound3Props {
  /**
   * Small text above the heading. Pass an empty string to hide it.
   * @defaultValue "404"
   */
  code?: string;
  /**
   * Heading of the page.
   * @defaultValue "Lost your way?"
   */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /**
   * Main button. Link with a `label` and an `href`.
   * @defaultValue { label: "Go back home", href: "/" }
   */
  primaryCta?: { label: string; href: string };
  /**
   * Second button. Link with a `label` and an `href`. `false` hides it.
   * @defaultValue { label: "Browse the blog", href: "#" }
   */
  secondaryCta?: { label: string; href: string } | false;
  /** Image or illustration next to the text. Shows a placeholder when left out. */
  media?: React.ReactNode;
  /** Classes added to the section. */
  className?: string;
}

export function NotFound3({
  code = "404",
  title = "Lost your way?",
  description = "We couldn't find that page, but there's plenty more to see. Head back home or explore what's new.",
  primaryCta = { label: "Go back home", href: "/" },
  secondaryCta = { label: "Browse the blog", href: "#" },
  media = <Placeholder className="aspect-square" />,
  className,
}: NotFound3Props) {
  return (
    <section data-slot="not-found" className={cn("w-full flex-1 bg-background py-24 md:py-32", className)}>
      <Container className="grid items-center gap-12 md:grid-cols-2">
        <div className="flex flex-col gap-6">
          {code && <p className="text-sm font-medium text-muted-foreground">{code}</p>}
          <Heading as="h1" size="display" className="text-balance">
            {title}
          </Heading>
          {description && <p className="text-muted-foreground">{description}</p>}
          <div className="flex flex-wrap gap-3">
            <ButtonLink href={primaryCta.href}>{primaryCta.label}</ButtonLink>
            {secondaryCta && (
              <ButtonLink href={secondaryCta.href} variant="outline">
                {secondaryCta.label}
              </ButtonLink>
            )}
          </div>
        </div>
        <div>{media}</div>
      </Container>
    </section>
  );
}
