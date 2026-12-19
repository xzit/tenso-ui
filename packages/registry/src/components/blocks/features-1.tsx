import * as React from "react";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { IconBox } from "@/components/ui/icon-box";
import { cn } from "@/lib/utils";

export interface Feature {
  /** Icon above the title, shown in a small square. The square is hidden when left out. */
  icon?: React.ReactNode;
  /** Title of the feature. */
  title: string;
  /** Text under the title. */
  description: string;
}

export interface Features1Props {
  /** Small label above the heading. Shows sample text when left out. */
  eyebrow?: string;
  /** Heading of the section. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Features shown in a grid. Each feature is described below. Shows sample features when left out. */
  features?: Feature[];
  /** Classes added to the section. */
  className?: string;
}

const sampleIcon = (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="size-5"
  >
    <rect x="3" y="3" width="7" height="7" rx="1.5" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" />
    <rect x="14" y="14" width="7" height="7" rx="1.5" />
  </svg>
);

const sampleFeatures: Feature[] = Array.from({ length: 6 }, (_, i) => ({
  icon: sampleIcon,
  title: `Feature ${i + 1}`,
  description: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse varius enim in eros.",
}));

export function Features1({
  eyebrow = "Features",
  title = "Short heading that explains the value",
  description = "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse varius enim in eros elementum tristique.",
  features = sampleFeatures,
  className,
}: Features1Props) {
  return (
    <section id="features" data-slot="features" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container>
        <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
          {eyebrow && <p className="text-sm font-medium text-muted-foreground">{eyebrow}</p>}
          <Heading className="text-balance">{title}</Heading>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        <ul className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <li key={feature.title} className="flex flex-col gap-3">
              {feature.icon && <IconBox>{feature.icon}</IconBox>}
              <Heading as="h3" className="text-lg">
                {feature.title}
              </Heading>
              <p className="text-sm text-muted-foreground">{feature.description}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
