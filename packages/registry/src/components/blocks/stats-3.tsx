import * as React from "react";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Placeholder } from "@/components/ui/placeholder";
import { cn } from "@/lib/utils";

export interface Stat {
  /** The number, as text, such as `"30%"`. */
  value: string;
  /** What the number measures. */
  label: string;
  /** Text under the label. */
  description?: string;
}

export interface Stats3Props {
  /** Small label above the heading. Shows sample text when left out. */
  eyebrow?: string;
  /** Heading of the section. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Image under the text. Shows a placeholder when left out; pass `null` to hide it. */
  media?: React.ReactNode;
  /** Numbers in cards, two by two. Each stat is described below. Shows four sample stats when left out. */
  stats?: Stat[];
  /** Classes added to the section. */
  className?: string;
}

const sampleStats: Stat[] = [
  { value: "3x", label: "Faster launches", description: "Teams ship their first site in days, not weeks." },
  { value: "60%", label: "Less time on fixes", description: "Fewer one-off styles to keep in sync." },
  { value: "2,000+", label: "Sites built", description: "From one-page offers to full online stores." },
  { value: "24/7", label: "Help when you need it", description: "Answers from real people, any time." },
];

export function Stats3({
  eyebrow = "Results",
  title = "Built to grow with you",
  description = "A short paragraph that puts the numbers in context and says why they matter.",
  media = <Placeholder className="aspect-video" />,
  stats = sampleStats,
  className,
}: Stats3Props) {
  return (
    <section data-slot="stats" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-4">
            {eyebrow && <p className="text-sm font-medium text-muted-foreground">{eyebrow}</p>}
            <Heading className="text-balance">{title}</Heading>
            {description && <p className="text-muted-foreground">{description}</p>}
          </div>
          {media}
        </div>
        <dl className="grid gap-4 sm:grid-cols-2">
          {stats.map((stat, i) => (
            <div
              key={`${stat.label}-${i}`}
              className={"flex flex-col gap-2 rounded-xl border border-border p-6 shadow-(--surface-shadow) bg-surface"}
            >
              <dt className="order-2 font-medium text-foreground">{stat.label}</dt>
              <dd className="order-1 font-heading text-4xl font-(--heading-weight) tracking-(--heading-tracking) text-foreground">
                {stat.value}
              </dd>
              {stat.description && <dd className="order-3 text-sm text-muted-foreground">{stat.description}</dd>}
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}
