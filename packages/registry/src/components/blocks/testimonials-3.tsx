import { Avatar } from "@/components/ui/avatar";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { cn } from "@/lib/utils";

export interface Testimonial {
  /** The quote. */
  quote: string;
  /** Name of the person. */
  name: string;
  /** Role, company or handle, under the name. */
  role?: string;
  /** Photo URL of the person. Shows `initials` when left out. */
  image?: string;
  /** Shown in the avatar when there is no `image`. Shows a person icon when left out too. */
  initials?: string;
}

export interface Testimonials3Props {
  /** Heading of the section. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Quotes in a masonry wall: columns of cards of different heights. Each quote is described below. Shows nine sample quotes when left out. */
  testimonials?: Testimonial[];
  /** Classes added to the section. */
  className?: string;
}

const quotes = [
  "Clear, practical and easy to follow. I used it at work the next day.",
  "The best money I spent this year. Short lessons that fit around my job, and real examples I could copy.",
  "Great support. Every question got an answer within a few hours.",
  "I had tried three other courses before this one. This is the first I actually finished.",
  "Simple to start with, and there's always a next step when you're ready for more.",
  "My team uses it as our shared reference now.",
  "Worth it for the templates alone.",
  "Friendly, well paced and to the point. It respects your time.",
  "I recommend it to every new freelancer I meet.",
];

const sampleTestimonials: Testimonial[] = quotes.map((quote, i) => ({
  quote,
  name: `Full name ${i + 1}`,
  role: "Role, Company",
  initials: `N${i + 1}`,
}));

export function Testimonials3({
  title = "Loved by thousands of learners",
  description = "Here's what people say after taking the course.",
  testimonials = sampleTestimonials,
  className,
}: Testimonials3Props) {
  return (
    <section data-slot="testimonials" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container>
        <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
          <Heading className="text-balance">{title}</Heading>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        <ul className="mt-12 columns-1 gap-6 sm:columns-2 lg:columns-3">
          {testimonials.map((item, i) => (
            <li key={`${item.name}-${i}`} className="mb-6 break-inside-avoid">
              <figure className="flex flex-col gap-5 rounded-xl border border-border p-6 shadow-(--surface-shadow) bg-surface">
                <blockquote className="text-foreground">“{item.quote}”</blockquote>
                <figcaption className="flex items-center gap-3">
                  <Avatar src={item.image} alt={item.image ? item.name : ""} fallback={item.initials} />
                  <span className="flex flex-col">
                    <span className="text-sm font-semibold text-foreground">{item.name}</span>
                    {item.role && <span className="text-sm text-muted-foreground">{item.role}</span>}
                  </span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
