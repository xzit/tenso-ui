import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { cn } from "@/lib/utils";

export interface FeatureStep {
  /** Heading of the step. */
  title: string;
  /** Text under the heading. */
  description: string;
}

export interface Features3Props {
  /** Small label above the heading. Shows sample text when left out. */
  eyebrow?: string;
  /** Heading of the section. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Numbered steps, in order, joined by a line. Each step is described below. Shows three sample steps when left out. */
  steps?: FeatureStep[];
  /** Button under the steps. Link with a `label` and an `href`. `false` hides it. Shows a sample link when left out. */
  cta?: { label: string; href: string } | false;
  /** Classes added to the section. */
  className?: string;
}

const sampleSteps: FeatureStep[] = [
  { title: "Sign up", description: "Create your account in a minute. No card needed to start." },
  { title: "Follow the lessons", description: "Work through short lessons at your own pace, on any device." },
  { title: "Get results", description: "Put what you learn to work and see the difference in a week." },
];

export function Features3({
  eyebrow = "How it works",
  title = "Three steps to get started",
  description = "A short line that explains what happens after someone signs up.",
  steps = sampleSteps,
  cta = { label: "Get started", href: "#" },
  className,
}: Features3Props) {
  return (
    <section data-slot="features" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container className="flex flex-col items-center gap-12">
        <div className="flex max-w-2xl flex-col items-center gap-4 text-center">
          {eyebrow && <p className="text-sm font-medium text-muted-foreground">{eyebrow}</p>}
          <Heading className="text-balance">{title}</Heading>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        <ol
          className={cn(
            "grid w-full gap-10 md:gap-8",
            steps.length === 2 && "md:grid-cols-2",
            steps.length === 3 && "md:grid-cols-3",
            steps.length >= 4 && "md:grid-cols-2 lg:grid-cols-4",
          )}
        >
          {steps.map((step, i) => (
            <li key={`${step.title}-${i}`} className="relative flex gap-5 md:flex-col md:items-center md:text-center">
              {i < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-12 bottom-[-2.5rem] left-6 w-px bg-border",
                    steps.length <= 3
                      ? "md:top-6 md:right-[-50%] md:bottom-auto md:left-[calc(50%+2rem)] md:h-px md:w-auto"
                      : "md:hidden lg:top-6 lg:right-[-50%] lg:bottom-auto lg:left-[calc(50%+2rem)] lg:block lg:h-px lg:w-auto",
                  )}
                />
              )}
              <span className="relative flex size-12 shrink-0 items-center justify-center rounded-full border border-border bg-background font-heading text-lg font-(--heading-weight) tracking-(--heading-tracking) text-foreground">
                {i + 1}
              </span>
              <div className="flex flex-col gap-2">
                <Heading as="h3" className="text-lg">
                  {step.title}
                </Heading>
                <p className="text-sm text-muted-foreground">{step.description}</p>
              </div>
            </li>
          ))}
        </ol>
        {cta && <ButtonLink href={cta.href}>{cta.label}</ButtonLink>}
      </Container>
    </section>
  );
}
