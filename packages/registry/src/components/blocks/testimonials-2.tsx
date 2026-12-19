import * as React from "react";
import { Avatar } from "@/components/ui/avatar";
import { Container } from "@/components/ui/container";
import { cn } from "@/lib/utils";

export interface Testimonials2Props {
  /** Company logo above the quote. Shows a text placeholder when left out; pass `null` to hide it. */
  logo?: React.ReactNode;
  /** The quote. Shows sample text when left out. */
  quote?: string;
  /** Name of the person. Shows sample text when left out. */
  name?: string;
  /** Role or company, next to the name. Shows sample text when left out. */
  role?: string;
  /** Photo URL of the person. Shows `initials` when left out. */
  image?: string;
  /** Shown in the avatar when there is no `image`. Shows a person icon when left out too. */
  initials?: string;
  /** Classes added to the section. */
  className?: string;
}

export function Testimonials2({
  logo = <span className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">Company</span>,
  quote = "We launched our new course page in a weekend. Sign-ups doubled in the first month, and we didn't touch a line of custom CSS.",
  name = "Full name",
  role = "Founder, Company",
  image,
  initials = "FN",
  className,
}: Testimonials2Props) {
  return (
    <section data-slot="testimonials" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container size="md">
        <figure className="flex flex-col items-center gap-8 text-center">
          {logo}
          <blockquote className="font-heading text-subtitle font-(--heading-weight) tracking-(--heading-tracking) text-foreground text-balance">
            “{quote}”
          </blockquote>
          <figcaption className="flex flex-col items-center gap-3 sm:flex-row sm:gap-4">
            <Avatar size="lg" src={image} alt={image ? name : ""} fallback={initials} />
            <span className="flex flex-col sm:items-start">
              <span className="font-semibold text-foreground">{name}</span>
              {role && <span className="text-sm text-muted-foreground">{role}</span>}
            </span>
          </figcaption>
        </figure>
      </Container>
    </section>
  );
}
