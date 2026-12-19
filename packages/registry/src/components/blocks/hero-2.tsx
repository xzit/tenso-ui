import * as React from "react";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Placeholder } from "@/components/ui/placeholder";
import { cn } from "@/lib/utils";

export interface Hero2Props {
  /** Main heading. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /**
   * Main button. Link with a `label` and an `href`.
   * @defaultValue { label: "Get started", href: "#" }
   */
  primaryCta?: { label: string; href: string };
  /**
   * Second button. Link with a `label` and an `href`.
   * @defaultValue { label: "Learn more", href: "#" }
   */
  secondaryCta?: { label: string; href: string };
  /** Image or other media under the text. Shows a placeholder when left out; pass `null` for a text-only hero. */
  media?: React.ReactNode;
  /** Classes added to the section. */
  className?: string;
}

export function Hero2({
  title = "Medium length hero headline goes here",
  description = "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse varius enim in eros elementum tristique.",
  primaryCta = { label: "Get started", href: "#" },
  secondaryCta = { label: "Learn more", href: "#" },
  media = <Placeholder className="aspect-video" />,
  className,
}: Hero2Props) {
  return (
    <section data-slot="hero" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container className="flex flex-col items-center gap-12">
        <div className="flex max-w-3xl flex-col items-center gap-6 text-center">
          <Heading as="h1" size="display" className="text-balance">
            {title}
          </Heading>
          {description && <p className="max-w-2xl text-base text-muted-foreground sm:text-lg">{description}</p>}
          <div className="flex flex-wrap justify-center gap-3">
            {primaryCta && (
              <ButtonLink href={primaryCta.href} size="lg">
                {primaryCta.label}
              </ButtonLink>
            )}
            {secondaryCta && (
              <ButtonLink href={secondaryCta.href} size="lg" variant="outline">
                {secondaryCta.label}
              </ButtonLink>
            )}
          </div>
        </div>
        {media && <div className="w-full">{media}</div>}
      </Container>
    </section>
  );
}
