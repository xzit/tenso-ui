import * as React from "react";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Field } from "@/components/ui/field";
import { Heading } from "@/components/ui/heading";
import { Input } from "@/components/ui/input";
import { Placeholder } from "@/components/ui/placeholder";
import { cn } from "@/lib/utils";

export interface Newsletter3Props {
  /** Heading. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Short list of what subscribers get, each with a check mark. Shows sample items when left out. */
  benefits?: string[];
  /**
   * Placeholder of the email field, also its accessible name.
   * @defaultValue "Enter your email"
   */
  placeholder?: string;
  /**
   * Label of the submit button.
   * @defaultValue "Subscribe"
   */
  buttonLabel?: string;
  /** Small print under the form. Shows sample text when left out. */
  note?: React.ReactNode;
  /** URL or server action the form sends its `email` field to. A URL gets a POST request. Without it the form submits to the current page. */
  action?: React.ComponentProps<"form">["action"];
  /** What is wrong with the email, from your action, such as `"This email is already subscribed."`. Shows under the field. */
  error?: string;
  /** What the field starts with. Give back what the reader wrote along with `error`, because React empties the form after a server action. */
  value?: string;
  /** Image on the side of the card, such as a cover of the newsletter. It fills its half, so give it `size-full object-cover`. Shows a placeholder when left out. */
  media?: React.ReactNode;
  /** Check mark before each benefit. Pass your own SVG or icon component, or `null` for none. */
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

export function Newsletter3({
  title = "Tips and resources, twice a month",
  description = "Practical ideas you can use the same day, from people who do the work.",
  benefits = ["Short guides and checklists", "Early access to new releases", "Members-only discounts"],
  placeholder = "Enter your email",
  buttonLabel = "Subscribe",
  note = "We care about your data. Unsubscribe at any time.",
  action,
  error,
  value,
  media = <Placeholder className="aspect-auto h-full min-h-56 rounded-none border-0" />,
  checkIcon = defaultCheckIcon,
  className,
}: Newsletter3Props) {
  return (
    <section data-slot="newsletter" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container>
        <div className="grid overflow-hidden rounded-xl border border-border shadow-(--surface-shadow) md:grid-cols-2 bg-surface">
          <div className="flex flex-col gap-6 p-6 sm:p-10">
            <div className="flex flex-col gap-3">
              <Heading size="subtitle" className="text-balance">
                {title}
              </Heading>
              {description && <p className="text-muted-foreground">{description}</p>}
            </div>
            {benefits.length > 0 && (
              <ul className="flex flex-col gap-2 text-sm text-foreground">
                {benefits.map((benefit) => (
                  <li key={benefit} className="flex gap-2">
                    {checkIcon}
                    {benefit}
                  </li>
                ))}
              </ul>
            )}
            <div className="flex flex-col gap-3">
              {/* A URL needs POST, or the browser puts the fields in the query string. A server action
                  posts on its own, and React rejects a method next to it. */}
              <form
                action={action}
                method={typeof action === "string" ? "post" : undefined}
                className="flex flex-col gap-3 text-start sm:flex-row sm:items-start"
              >
                <Field label={placeholder} hideLabel error={error} className="flex-1">
                  <Input
                    type="email"
                    name="email"
                    required
                    autoComplete="email"
                    placeholder={placeholder}
                    defaultValue={value}
                  />
                </Field>
                <Button type="submit">{buttonLabel}</Button>
              </form>
              {note && <p className="text-xs text-muted-foreground">{note}</p>}
            </div>
          </div>
          <div className="order-first md:order-last">{media}</div>
        </div>
      </Container>
    </section>
  );
}
