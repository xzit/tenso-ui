import * as React from "react";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Placeholder } from "@/components/ui/placeholder";
import { cn } from "@/lib/utils";

export interface Header3Props {
  /** Small label above the heading. Shows sample text when left out. */
  eyebrow?: string;
  /** Heading of the page. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Image next to the text, under it on phones. Shows a placeholder when left out. */
  media?: React.ReactNode;
  /** Classes added to the header. */
  className?: string;
}

export function Header3({
  eyebrow = "Tagline",
  title = "Page heading goes here",
  description = "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse varius enim in eros elementum tristique.",
  media = <Placeholder className="aspect-[4/3]" />,
  className,
}: Header3Props) {
  return (
    <header data-slot="header" className={cn("w-full bg-background py-12 md:py-16", className)}>
      <Container className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
        <div className="flex flex-col gap-4">
          {eyebrow && <p className="text-sm font-medium text-muted-foreground">{eyebrow}</p>}
          <Heading as="h1" size="display" className="text-balance">
            {title}
          </Heading>
          {description && <p className="text-base text-muted-foreground sm:text-lg">{description}</p>}
        </div>
        {media && <div className="w-full">{media}</div>}
      </Container>
    </header>
  );
}
