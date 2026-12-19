import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { cn } from "@/lib/utils";

export interface Stat {
  /** The number, as text, such as `"30%"`. */
  value: string;
  /** What the number measures. */
  label: string;
  /** Text under the label. */
  description?: string;
}

export interface Stats1Props {
  /** Small label above the heading. Shows sample text when left out. */
  eyebrow?: string;
  /** Heading of the section. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Numbers in a grid. Each stat is described below. Shows sample stats when left out. */
  stats?: Stat[];
  /** Classes added to the section. */
  className?: string;
}

const sampleStats: Stat[] = [
  { value: "30%", label: "Short label", description: "Lorem ipsum dolor sit amet, consectetur adipiscing elit." },
  { value: "120+", label: "Short label", description: "Lorem ipsum dolor sit amet, consectetur adipiscing elit." },
  { value: "4.9", label: "Short label", description: "Lorem ipsum dolor sit amet, consectetur adipiscing elit." },
  { value: "24/7", label: "Short label", description: "Lorem ipsum dolor sit amet, consectetur adipiscing elit." },
];

export function Stats1({
  eyebrow = "Results",
  title = "Short heading about the numbers",
  description = "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse varius enim in eros elementum tristique.",
  stats = sampleStats,
  className,
}: Stats1Props) {
  return (
    <section data-slot="stats" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container className="flex flex-col gap-12">
        <div className="flex max-w-2xl flex-col gap-4">
          {eyebrow && <p className="text-sm font-medium text-muted-foreground">{eyebrow}</p>}
          <Heading className="text-balance">{title}</Heading>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        <dl className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat, i) => (
            <div key={`${stat.label}-${i}`} className="flex flex-col gap-2 border-l border-border pl-6">
              <dt className="order-2 font-heading text-base font-(--heading-weight) tracking-(--heading-tracking) text-foreground">
                {stat.label}
              </dt>
              <dd className="order-1 font-heading text-5xl font-(--heading-weight) tracking-(--heading-tracking) text-foreground">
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
