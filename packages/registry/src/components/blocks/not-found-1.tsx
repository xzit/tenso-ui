import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { cn } from "@/lib/utils";

export interface NotFound1Props {
  /**
   * Large code above the heading. Pass an empty string to hide it.
   * @defaultValue "404"
   */
  code?: string;
  /**
   * Heading of the page.
   * @defaultValue "Page not found"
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
   * @defaultValue { label: "Contact support", href: "#" }
   */
  secondaryCta?: { label: string; href: string } | false;
  /** Classes added to the section. */
  className?: string;
}

export function NotFound1({
  code = "404",
  title = "Page not found",
  description = "Sorry, we couldn't find the page you're looking for. It may have moved or never existed.",
  primaryCta = { label: "Go back home", href: "/" },
  secondaryCta = { label: "Contact support", href: "#" },
  className,
}: NotFound1Props) {
  return (
    <section
      data-slot="not-found"
      className={cn("flex w-full flex-1 items-center bg-background py-24 md:py-32", className)}
    >
      <Container size="sm" className="flex flex-col items-center gap-6 text-center">
        {code && (
          <p className="font-heading text-7xl font-(--heading-weight) tracking-(--heading-tracking) text-muted-foreground sm:text-8xl">
            {code}
          </p>
        )}
        <div className="flex flex-col gap-3">
          <Heading as="h1" className="text-balance">
            {title}
          </Heading>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <ButtonLink href={primaryCta.href}>{primaryCta.label}</ButtonLink>
          {secondaryCta && (
            <ButtonLink href={secondaryCta.href} variant="outline">
              {secondaryCta.label}
            </ButtonLink>
          )}
        </div>
      </Container>
    </section>
  );
}
