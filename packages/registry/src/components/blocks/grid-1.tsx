import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Media, type MediaSource } from "@/components/ui/media";
import { cn } from "@/lib/utils";

export interface GridItem {
  /** Title under the image, such as a name or a project. */
  title: string;
  /** Short line under the title, such as a role or a category. */
  subtitle?: string;
  /** Longer text under the subtitle. */
  description?: string;
  /** Image of the item: `{ src, alt }`, or an element of your own. Shows a placeholder when left out. */
  image?: MediaSource;
  /** Makes the whole card a link. */
  href?: string;
}

const columnClasses = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
};

export interface Grid1Props {
  /** Small text above the heading. Shows sample text when left out. */
  eyebrow?: string;
  /** Heading of the section. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Cards in the grid, such as people, projects or places. Each item is described below. Shows six sample items when left out. */
  items?: GridItem[];
  /**
   * Columns on large screens. Small screens show one column, and medium screens two.
   * @defaultValue 3
   */
  columns?: keyof typeof columnClasses;
  /** Classes added to the section. */
  className?: string;
}

const sampleItems: GridItem[] = Array.from({ length: 6 }, (_, i) => ({
  title: `Item name ${i + 1}`,
  subtitle: "Subtitle",
  description: "One or two lines that say a little more about this item.",
}));

export function Grid1({
  eyebrow = "Our team",
  title = "The people behind the work",
  description = "A short line that introduces the items in this grid.",
  items = sampleItems,
  columns = 3,
  className,
}: Grid1Props) {
  return (
    <section data-slot="grid" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container>
        <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
          {eyebrow && <p className="text-sm font-medium text-muted-foreground">{eyebrow}</p>}
          <Heading className="text-balance">{title}</Heading>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        <ul className={cn("mt-12 grid gap-x-6 gap-y-10", columnClasses[columns])}>
          {items.map((item) => {
            const content = (
              <>
                <div className="overflow-hidden rounded-lg">
                  <Media source={item.image} className="aspect-4/3 rounded-lg" />
                </div>
                <div className="flex flex-col gap-1">
                  <Heading as="h3" className="text-lg">
                    {item.title}
                  </Heading>
                  {item.subtitle && <p className="text-sm text-muted-foreground">{item.subtitle}</p>}
                </div>
                {item.description && <p className="text-sm text-muted-foreground">{item.description}</p>}
              </>
            );
            return (
              <li key={item.title}>
                {item.href ? (
                  <a href={item.href} className="group flex flex-col gap-4 [&_h3]:group-hover:underline">
                    {content}
                  </a>
                ) : (
                  <div className="flex flex-col gap-4">{content}</div>
                )}
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
