import * as React from "react";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { cn } from "@/lib/utils";

export interface Pricing3Props {
  /** Small label above the heading. Shows sample text when left out. */
  eyebrow?: string;
  /** Heading of the section. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Name of the offer, at the top of the card. Shows sample text when left out. */
  name?: string;
  /** What the offer includes, one line each. Shows sample items when left out. */
  includes?: string[];
  /** Price, as text, such as `"$149"`. Shows a sample price when left out. */
  price?: string;
  /** Price before a discount, shown struck through next to the price. Shows a sample price when left out; pass an empty string to hide it. */
  compareAtPrice?: string;
  /** Short line under the price, such as `"One-time payment"`. Shows sample text when left out. */
  priceNote?: string;
  /**
   * Main button. Link with a `label` and an `href`.
   * @defaultValue { label: "Get instant access", href: "#" }
   */
  cta?: { label: string; href: string };
  /** Small print under the button, such as a guarantee. Shows sample text when left out; pass `null` to hide it. */
  guarantee?: React.ReactNode;
  /** Check mark before each item. Pass your own SVG or icon component, or `null` for none. */
  checkIcon?: React.ReactNode;
  /** Classes added to the section. */
  className?: string;
}

const defaultCheckIcon = (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="mt-0.5 size-4 shrink-0 text-primary-muted-foreground"
  >
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

export function Pricing3({
  eyebrow = "Pricing",
  title = "One price, everything included",
  description = "Pay once and keep lifetime access to every lesson and update.",
  name = "Complete course",
  includes = [
    "40 video lessons, about 8 hours",
    "Workbooks and templates",
    "Private community access",
    "Certificate of completion",
    "Every future update",
    "Lifetime access",
  ],
  price = "$149",
  compareAtPrice = "$249",
  priceNote = "One-time payment",
  cta = { label: "Get instant access", href: "#" },
  guarantee = "30-day money-back guarantee. No questions asked.",
  checkIcon = defaultCheckIcon,
  className,
}: Pricing3Props) {
  return (
    <section
      id="pricing"
      data-slot="pricing"

      className={cn("w-full bg-background py-16 md:py-24", className)}
    >
      <Container size="lg" className="flex flex-col items-center gap-12">
        <div className="flex max-w-2xl flex-col items-center gap-4 text-center">
          {eyebrow && <p className="text-sm font-medium text-muted-foreground">{eyebrow}</p>}
          <Heading className="text-balance">{title}</Heading>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        <div className="grid w-full overflow-hidden rounded-xl border border-border shadow-(--surface-shadow) md:grid-cols-[3fr_2fr] bg-surface">
          <div className="flex flex-col gap-6 p-6 sm:p-10">
            <Heading as="h3" className="text-2xl">
              {name}
            </Heading>
            <ul className="grid gap-3 text-sm text-foreground sm:grid-cols-2">
              {includes.map((item, i) => (
                <li key={`${item}-${i}`} className="flex gap-3">
                  {checkIcon}
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col justify-center gap-6 border-t border-border bg-muted p-6 text-center sm:p-10 md:border-t-0 md:border-l">
            <div className="flex flex-col gap-1">
              <p className="flex items-baseline justify-center gap-2">
                <span className="font-heading text-5xl font-(--heading-weight) tracking-(--heading-tracking) text-foreground">
                  {price}
                </span>
                {compareAtPrice && (
                  <s className="text-lg text-muted-foreground">
                    <span className="sr-only">Was </span>
                    {compareAtPrice}
                  </s>
                )}
              </p>
              {priceNote && <p className="text-sm text-muted-foreground">{priceNote}</p>}
            </div>
            <ButtonLink href={cta.href} size="lg" className="w-full">
              {cta.label}
            </ButtonLink>
            {guarantee && <p className="text-xs text-muted-foreground">{guarantee}</p>}
          </div>
        </div>
      </Container>
    </section>
  );
}
