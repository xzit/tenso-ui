import * as React from "react";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Placeholder } from "@/components/ui/placeholder";
import { cn } from "@/lib/utils";

export interface Cta2Props {
  /** Heading of the section. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /**
   * Main button. Link with a `label` and an `href`.
   * @defaultValue { label: "Get started", href: "#" }
   */
  primaryCta?: { label: string; href: string };
  /**
   * Second button. Link with a `label` and an `href`. `false` hides it.
   * @defaultValue { label: "Learn more", href: "#" }
   */
  secondaryCta?: { label: string; href: string } | false;
  /** Image next to the text, under it on phones. It fills its half of the card, so give it `size-full object-cover`. Shows a placeholder when left out. */
  media?: React.ReactNode;
  /** Classes added to the section. */
  className?: string;
}

export function Cta2({
  title = "Ready to get started?",
  description = "Join thousands of people who already use it every day. Set up takes less than five minutes.",
  primaryCta = { label: "Get started", href: "#" },
  secondaryCta = { label: "Learn more", href: "#" },
  media = <Placeholder className="aspect-auto h-full min-h-64 rounded-none border-0" />,
  className,
}: Cta2Props) {
  return (
    <section data-slot="cta" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container>
        <div className="grid overflow-hidden rounded-xl border border-border shadow-(--surface-shadow) md:grid-cols-2 bg-surface">
          <div className="flex flex-col items-start justify-center gap-6 p-6 sm:p-12">
            <Heading className="text-balance">{title}</Heading>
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
        </div>
      </Container>
    </section>
  );
}
