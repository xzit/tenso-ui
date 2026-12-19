import { Container } from "@/components/ui/container";
import { cn } from "@/lib/utils";

export interface Stat {
  /** The number, as text, such as `"30%"`. */
  value: string;
  /** What the number measures. */
  label: string;
}

export interface Stats2Props {
  /** Line above the numbers. Shows sample text when left out. Pass an empty string to hide it. */
  title?: string;
  /** Numbers in one row, split by lines. Each stat is described below. Shows four sample stats when left out. */
  stats?: Stat[];
  /** Classes added to the section. */
  className?: string;
}

const sampleStats: Stat[] = [
  { value: "12k+", label: "Students" },
  { value: "4.9/5", label: "Average rating" },
  { value: "96%", label: "Finish the course" },
  { value: "40+", label: "Countries" },
];

export function Stats2({ title = "Numbers that speak for themselves", stats = sampleStats, className }: Stats2Props) {
  return (
    <section data-slot="stats" className={cn("w-full bg-background py-12 md:py-16", className)}>
      <Container className="flex flex-col gap-8">
        {title && <p className="text-center text-sm font-medium text-muted-foreground">{title}</p>}
        <dl className="grid grid-cols-2 gap-y-8 md:grid-cols-4 md:divide-x md:divide-border">
          {stats.map((stat, i) => (
            <div key={`${stat.label}-${i}`} className="flex flex-col items-center gap-1 px-4 text-center">
              <dt className="order-2 text-sm text-muted-foreground">{stat.label}</dt>
              <dd className="order-1 font-heading text-4xl font-(--heading-weight) tracking-(--heading-tracking) text-foreground sm:text-5xl">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}
