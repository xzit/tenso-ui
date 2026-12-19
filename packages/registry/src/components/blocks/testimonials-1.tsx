import * as React from "react";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { cn } from "@/lib/utils";

export interface Testimonial {
  /** The quote. */
  quote: string;
  /** Name of the person. */
  name: string;
  /** Role or company, under the name. */
  role?: string;
  /** Photo of the person. Shows a gray circle when left out. */
  avatar?: React.ReactNode;
  /** Whole stars from 0 to 5. Leave it out to hide the rating. */
  rating?: number;
}

export interface Testimonials1Props {
  /** Heading of the section. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Quotes shown as cards. Each quote is described below. Shows sample quotes when left out. */
  testimonials?: Testimonial[];
  /** Icon for each rating star. Pass your own SVG or icon component that draws with `currentColor`; empty stars take the border color. Defaults to a star. */
  ratingIcon?: React.ReactNode;
  /** Classes added to the section. */
  className?: string;
}

const sampleTestimonials: Testimonial[] = Array.from({ length: 3 }, () => ({
  quote:
    "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse varius enim in eros elementum tristique. Duis cursus, mi quis viverra ornare.",
  name: "Name Surname",
  role: "Position, Company",
  rating: 5,
}));

function Rating({ value, icon }: { value: number; icon?: React.ReactNode }) {
  const stars = Math.max(0, Math.min(5, Math.round(value)));
  return (
    <div className="flex gap-1" role="img" aria-label={`${stars} out of 5 stars`}>
      {/* Empty stars keep the same shape in the border color, so the five read as one row at any rating. */}
      {Array.from({ length: 5 }, (_, i) =>
        icon ? (
          <span
            key={i}
            aria-hidden="true"
            className={cn("flex [&_svg]:size-5", i < stars ? "text-foreground" : "text-border")}
          >
            {icon}
          </span>
        ) : (
          <svg
            key={i}
            aria-hidden="true"
            viewBox="0 0 24 24"
            className={cn("size-5 fill-current stroke-current", i < stars ? "text-foreground" : "text-border")}
            strokeWidth="1.5"
            strokeLinejoin="round"
          >
            {/* Star icon from Lucide (ISC License, Copyright (c) Lucide Icons and Contributors). */}
            <path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z" />
          </svg>
        ),
      )}
    </div>
  );
}

export function Testimonials1({
  title = "Customer testimonials",
  description = "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
  testimonials = sampleTestimonials,
  ratingIcon,
  className,
}: Testimonials1Props) {
  return (
    <section data-slot="testimonials" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container>
        <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
          <Heading className="text-balance">{title}</Heading>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        <ul className="mt-12 grid gap-6 md:grid-cols-3">
          {testimonials.map((item, i) => (
            <li key={`${item.name}-${i}`} className="flex">
              <Card className="w-full gap-6">
                {item.rating !== undefined && <Rating value={item.rating} icon={ratingIcon} />}
                <figure className="flex flex-1 flex-col gap-6">
                  <blockquote className="text-base text-foreground">“{item.quote}”</blockquote>
                  <figcaption className="mt-auto flex items-center gap-3">
                    {item.avatar ?? <span aria-hidden="true" className="size-10 shrink-0 rounded-full bg-muted" />}
                    <span className="flex flex-col">
                      <span className="text-sm font-semibold text-foreground">{item.name}</span>
                      {item.role && <span className="text-sm text-muted-foreground">{item.role}</span>}
                    </span>
                  </figcaption>
                </figure>
              </Card>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
