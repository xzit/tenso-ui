import * as React from "react";
import { Avatar } from "@/components/ui/avatar";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { cn } from "@/lib/utils";

export interface GridEntry {
  /** Title of the row, such as a name. */
  title: string;
  /** Short line under the title, such as a role. */
  subtitle?: string;
  /** Photo URL shown in the round avatar. */
  image?: string;
  /** Shown in the avatar when there is no `image`, usually initials or an icon. Shows a person icon when left out too. */
  initials?: React.ReactNode;
  /** Makes the whole row a link. */
  href?: string;
}

export interface Grid2Props {
  /** Heading of the section. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Compact rows, each with an avatar, such as people or partners. Each entry is described below. Shows nine sample entries when left out. */
  entries?: GridEntry[];
  /** Classes added to the section. */
  className?: string;
}

const sampleEntries: GridEntry[] = Array.from({ length: 9 }, (_, i) => ({
  title: `Full name ${i + 1}`,
  subtitle: "Role or title",
  initials: `N${i + 1}`,
}));

export function Grid2({
  title = "Meet the team",
  description = "The people you will work with, from the first call to launch day.",
  entries = sampleEntries,
  className,
}: Grid2Props) {
  return (
    <section data-slot="grid" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container className="grid gap-10 lg:grid-cols-3 lg:gap-16">
        <div className="flex flex-col gap-4">
          <Heading className="text-balance">{title}</Heading>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:col-span-2">
          {entries.map((entry) => {
            const content = (
              <>
                <Avatar size="lg" src={entry.image} alt={entry.image ? entry.title : ""} fallback={entry.initials} />
                <div className="flex min-w-0 flex-col">
                  <Heading as="h3" className="text-base truncate">
                    {entry.title}
                  </Heading>
                  {entry.subtitle && <p className="truncate text-sm text-muted-foreground">{entry.subtitle}</p>}
                </div>
              </>
            );
            return (
              <li key={entry.title}>
                {entry.href ? (
                  <a href={entry.href} className="group flex items-center gap-4 [&_h3]:group-hover:underline">
                    {content}
                  </a>
                ) : (
                  <div className="flex items-center gap-4">{content}</div>
                )}
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
