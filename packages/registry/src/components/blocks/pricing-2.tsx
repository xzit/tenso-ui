import * as React from "react";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

export interface BillingPlan {
  /** Name of the plan. */
  name: string;
  /** Text under the name. */
  description?: string;
  /** Price per month, as text, such as `"$19"`. */
  monthlyPrice: string;
  /** Price per year, as text, such as `"$190"`. */
  yearlyPrice: string;
  /** What the plan includes, one line each. */
  features: string[];
  /** Button of the plan. Link with a `label` and an `href`. */
  cta: { label: string; href: string };
  /** Gives the plan the main button and a label. */
  featured?: boolean;
  /** Label next to a featured plan's name, such as `"Most popular"`. */
  badge?: string;
}

export interface Pricing2Props {
  /** Heading of the section. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Plans side by side in one panel. Each plan is described below. Shows three sample plans when left out. */
  plans?: BillingPlan[];
  /**
   * Labels of the switch and of the period after each price.
   * @defaultValue { monthly: "Monthly", yearly: "Yearly", perMonth: "/mo", perYear: "/yr" }
   */
  labels?: { monthly: string; yearly: string; perMonth: string; perYear: string };
  /** Short note next to the yearly option, such as a discount. Shows sample text when left out; pass an empty string to hide it. */
  yearlyNote?: string;
  /** Check mark before each feature. Pass your own SVG or icon component, or `null` for none. */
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
    className="mt-0.5 size-4 shrink-0 text-primary-muted-foreground"
  >
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

const samplePlans: BillingPlan[] = [
  {
    name: "Starter",
    description: "For people getting started.",
    monthlyPrice: "$12",
    yearlyPrice: "$120",
    features: ["One project", "Basic templates", "Email support"],
    cta: { label: "Start free trial", href: "#" },
  },
  {
    name: "Pro",
    description: "For growing teams.",
    monthlyPrice: "$29",
    yearlyPrice: "$290",
    features: ["Unlimited projects", "All templates", "Priority support", "Custom domain"],
    cta: { label: "Start free trial", href: "#" },
    featured: true,
    badge: "Most popular",
  },
  {
    name: "Business",
    description: "For larger companies.",
    monthlyPrice: "$79",
    yearlyPrice: "$790",
    features: ["Everything in Pro", "Team roles", "Audit history", "Dedicated help"],
    cta: { label: "Contact sales", href: "#" },
  },
];

export function Pricing2({
  title = "Simple pricing for everyone",
  description = "Pick a plan and switch or cancel any time.",
  plans = samplePlans,
  labels = { monthly: "Monthly", yearly: "Yearly", perMonth: "/mo", perYear: "/yr" },
  yearlyNote = "2 months free",
  featureIcon = defaultFeatureIcon,
  className,
}: Pricing2Props) {
  const name = React.useId();
  return (
    <section
      id="pricing"
      data-slot="pricing"
      className={cn("group/pricing w-full bg-background py-16 md:py-24", className)}
    >
      <Container className="flex flex-col items-center gap-10">
        <div className="flex max-w-2xl flex-col items-center gap-4 text-center">
          <Heading className="text-balance">{title}</Heading>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        <fieldset>
          <legend className="sr-only">Billing period</legend>
          <ToggleGroup name={name} defaultValue="monthly">
            <ToggleGroupItem value="monthly">{labels.monthly}</ToggleGroupItem>
            <ToggleGroupItem value="yearly">
              {labels.yearly}
              {yearlyNote && <span className="text-xs text-muted-foreground">{yearlyNote}</span>}
            </ToggleGroupItem>
          </ToggleGroup>
        </fieldset>
        <ul className="grid w-full divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface shadow-(--surface-shadow) lg:grid-cols-3 lg:divide-x lg:divide-y-0">
          {plans.map((plan) => (
            <li
              key={plan.name}
              data-featured={plan.featured ? "" : undefined}
              className="flex flex-col gap-6 p-6 sm:p-8"
            >
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Heading as="h3" className="text-lg">
                    {plan.name}
                  </Heading>
                  {plan.featured && plan.badge && (
                    <span className="text-xs font-medium text-muted-foreground">{plan.badge}</span>
                  )}
                </div>
                {plan.description && <p className="text-sm text-muted-foreground">{plan.description}</p>}
              </div>
              <p className="flex items-baseline gap-1">
                <span className="flex items-baseline gap-1 group-has-[[data-slot=toggle-group-input][value=yearly]:checked]/pricing:hidden">
                  <span className="font-heading text-5xl font-(--heading-weight) tracking-(--heading-tracking) text-foreground">
                    {plan.monthlyPrice}
                  </span>
                  <span className="text-muted-foreground">{labels.perMonth}</span>
                </span>
                <span className="hidden items-baseline gap-1 group-has-[[data-slot=toggle-group-input][value=yearly]:checked]/pricing:flex">
                  <span className="font-heading text-5xl font-(--heading-weight) tracking-(--heading-tracking) text-foreground">
                    {plan.yearlyPrice}
                  </span>
                  <span className="text-muted-foreground">{labels.perYear}</span>
                </span>
              </p>
              <ButtonLink href={plan.cta.href} variant={plan.featured ? "primary" : "outline"} className="w-full">
                {plan.cta.label}
              </ButtonLink>
              <ul className="flex flex-col gap-3 text-sm text-foreground">
                {plan.features.map((feature, i) => (
                  <li key={`${feature}-${i}`} className="flex gap-3">
                    {featureIcon}
                    {feature}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
