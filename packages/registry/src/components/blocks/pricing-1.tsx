import type * as React from "react";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export interface PricingPlan {
  /** Name of the plan. */
  name: string;
  /** Text under the name. */
  description?: string;
  /** Price, as text, such as `"$19"`. */
  price: string;
  /** Text after the price, such as `"/mo"`. */
  period?: string;
  /** What the plan includes, one line each. */
  features: string[];
  /** Button of the plan. Link with a `label` and an `href`. */
  cta: { label: string; href: string };
  /** Highlights the plan and shows its badge. */
  featured?: boolean;
  /** Badge on a featured plan, such as `"Most popular"`. */
  badge?: string;
}

export interface Pricing1Props {
  /** Small label above the heading. Shows sample text when left out. */
  eyebrow?: string;
  /** Heading of the section. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Plans shown as cards. Each plan is described below. Shows sample plans when left out. */
  plans?: PricingPlan[];
  /** Icon before each feature. Pass your own SVG or icon component, or `null` for none. Defaults to a check mark. */
  featureIcon?: React.ReactNode;
  /** Classes added to the section. */
  className?: string;
}

const defaultFeatureIcon = (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

const sampleFeatures = ["Feature text goes here", "Feature text goes here", "Feature text goes here"];

const samplePlans: PricingPlan[] = [
  {
    name: "Basic plan",
    description: "Lorem ipsum dolor sit amet.",
    price: "$19",
    period: "/mo",
    features: sampleFeatures,
    cta: { label: "Get started", href: "#" },
  },
  {
    name: "Business plan",
    description: "Lorem ipsum dolor sit amet.",
    price: "$29",
    period: "/mo",
    features: [...sampleFeatures, "Feature text goes here"],
    cta: { label: "Get started", href: "#" },
    featured: true,
    badge: "Most popular",
  },
  {
    name: "Enterprise plan",
    description: "Lorem ipsum dolor sit amet.",
    price: "$49",
    period: "/mo",
    features: [...sampleFeatures, "Feature text goes here", "Feature text goes here"],
    cta: { label: "Contact sales", href: "#" },
  },
];

export function Pricing1({
  eyebrow = "Pricing",
  title = "Pricing plan",
  description = "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
  plans = samplePlans,
  featureIcon = defaultFeatureIcon,
  className,
}: Pricing1Props) {
  return (
    <section
      id="pricing"
      data-slot="pricing"

      className={cn("w-full bg-background py-16 md:py-24", className)}
    >
      <Container>
        <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
          {eyebrow && <p className="text-sm font-medium text-muted-foreground">{eyebrow}</p>}
          <Heading className="text-balance">{title}</Heading>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        <ul className="mt-12 grid items-stretch gap-6 lg:grid-cols-3">
          {plans.map((plan) => (
            <li key={plan.name} className="flex">
              <Card
                data-featured={plan.featured ? "" : undefined}
                className={cn("w-full gap-6", plan.featured && "border-primary ring-1 ring-primary")}
              >
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle>{plan.name}</CardTitle>
                    {plan.featured && plan.badge && <Badge variant="primary">{plan.badge}</Badge>}
                  </div>
                  {plan.description && <CardDescription>{plan.description}</CardDescription>}
                </CardHeader>
                <p className="flex items-baseline gap-1">
                  <span className="font-heading text-5xl font-(--heading-weight) tracking-(--heading-tracking) text-foreground">
                    {plan.price}
                  </span>
                  {plan.period && <span className="text-muted-foreground">{plan.period}</span>}
                </p>
                <Separator />
                <CardContent>
                  <ul className="flex flex-col gap-3">
                    {plan.features.map((feature, i) => (
                      <li key={`${feature}-${i}`} className="flex items-start gap-3 text-foreground">
                        {featureIcon && (
                          <span
                            aria-hidden="true"
                            className="mt-0.5 flex shrink-0 text-primary-muted-foreground [&_svg]:size-4"
                          >
                            {featureIcon}
                          </span>
                        )}
                        {feature}
                      </li>
                    ))}
                  </ul>
                </CardContent>
                <CardFooter>
                  <ButtonLink href={plan.cta.href} variant={plan.featured ? "primary" : "outline"} className="w-full">
                    {plan.cta.label}
                  </ButtonLink>
                </CardFooter>
              </Card>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
