import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { cn } from "@/lib/utils";

export interface Header1Props {
  /** Small label above the heading. Shows sample text when left out. */
  eyebrow?: string;
  /** Heading of the page. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Classes added to the header. */
  className?: string;
}

export function Header1({
  eyebrow = "Tagline",
  title = "Page heading goes here",
  description = "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse varius enim in eros elementum tristique.",
  className,
}: Header1Props) {
  return (
    <header data-slot="header" className={cn("w-full border-b border-border bg-surface py-16 md:py-20", className)}>
      <Container size="sm" className="flex flex-col items-center gap-4 text-center">
        {eyebrow && <p className="text-sm font-medium text-muted-foreground">{eyebrow}</p>}
        <Heading as="h1" size="display" className="text-balance">
          {title}
        </Heading>
        {description && <p className="max-w-2xl text-base text-muted-foreground sm:text-lg">{description}</p>}
      </Container>
    </header>
  );
}
