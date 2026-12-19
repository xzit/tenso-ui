import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { cn } from "@/lib/utils";

export interface Cta3Props {
  /** Heading of the band. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /**
   * Main button. Link with a `label` and an `href`.
   * @defaultValue { label: "Start now", href: "#" }
   */
  primaryCta?: { label: string; href: string };
  /**
   * Second button. Link with a `label` and an `href`. `false` hides it.
   * @defaultValue { label: "Talk to us", href: "#" }
   */
  secondaryCta?: { label: string; href: string } | false;
  /** Classes added to the section. */
  className?: string;
}

export function Cta3({
  title = "Start building today",
  description = "Everything you need is ready. Pick a plan, or try it free first.",
  primaryCta = { label: "Start now", href: "#" },
  secondaryCta = { label: "Talk to us", href: "#" },
  className,
}: Cta3Props) {
  return (
    <section
      data-slot="cta"
      className={cn(
        // A band in the primary color: the section sets the default roles its content reads to primary's
        // roles, so text, outline buttons and focus rings follow. As in Radix, every text on the solid fill
        // takes the one color designed for it; text-foreground sets the section's own text color, which is
        // otherwise inherited already resolved from the page.
        "w-full bg-background text-foreground py-16 md:py-20",
        "[--background:--theme(--color-primary)] [--foreground:--theme(--color-primary-foreground)]",
        "[--muted-foreground:--theme(--color-primary-foreground)] [--muted:--theme(--color-primary-hover)]",
        "[--muted-hover:--theme(--color-primary-hover)] [--input:--theme(--color-primary-foreground)]",
        "[--ring:--theme(--color-primary-foreground)]",
        className,
      )}
    >
      <Container className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
        <div className="flex max-w-2xl flex-col gap-3">
          <Heading className="text-balance">{title}</Heading>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        <div className="flex shrink-0 flex-wrap gap-3">
          <ButtonLink
            href={primaryCta.href}
            size="lg"
            className="bg-primary-foreground text-primary hover:bg-primary-foreground/90"
          >
            {primaryCta.label}
          </ButtonLink>
          {secondaryCta && (
            <ButtonLink href={secondaryCta.href} variant="outline" size="lg">
              {secondaryCta.label}
            </ButtonLink>
          )}
        </div>
      </Container>
    </section>
  );
}
