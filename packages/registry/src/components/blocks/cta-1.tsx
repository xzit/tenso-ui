import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { cn } from "@/lib/utils";

export interface Cta1Props {
  /** Heading of the banner. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /**
   * Main button.
   * @defaultValue { label: "Get started", href: "#" }
   */
  primaryCta?: { label: string; href: string };
  /**
   * Second button, next to the main one. `false` hides it.
   * @defaultValue { label: "Learn more", href: "#" }
   */
  secondaryCta?: { label: string; href: string } | false;
  /** Classes added to the section. */
  className?: string;
}

export function Cta1({
  title = "Medium length heading goes here",
  description = "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse varius enim in eros.",
  primaryCta = { label: "Get started", href: "#" },
  secondaryCta = { label: "Learn more", href: "#" },
  className,
}: Cta1Props) {
  return (
    <section data-slot="cta" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container>
        <div className="flex flex-col items-center gap-6 rounded-xl border border-border px-6 py-12 text-center shadow-(--surface-shadow) md:px-12 md:py-16 bg-surface">
          <Heading className="max-w-2xl text-balance">{title}</Heading>
          {description && <p className="max-w-xl text-muted-foreground">{description}</p>}
          <div className="flex flex-col gap-3 sm:flex-row">
            <ButtonLink href={primaryCta.href} size="lg">
              {primaryCta.label}
            </ButtonLink>
            {secondaryCta && (
              <ButtonLink href={secondaryCta.href} variant="outline" size="lg">
                {secondaryCta.label}
              </ButtonLink>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
