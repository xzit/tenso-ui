import * as React from "react";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Field } from "@/components/ui/field";
import { Heading } from "@/components/ui/heading";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface Newsletter1Props {
  /** Heading on the left. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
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
  /** Classes added to the section. */
  className?: string;
}

export function Newsletter1({
  title = "Subscribe to our newsletter",
  description = "Get new articles, product updates and offers in your inbox, about once a month.",
  placeholder = "Enter your email",
  buttonLabel = "Subscribe",
  note = "We care about your data. Unsubscribe at any time.",
  action,
  error,
  value,
  className,
}: Newsletter1Props) {
  return (
    <section data-slot="newsletter" className={cn("w-full bg-background py-12 md:py-16", className)}>
      <Container className="grid items-center gap-8 md:grid-cols-2 md:gap-12">
        <div className="flex flex-col gap-2">
          <Heading size="subtitle" className="text-balance">
            {title}
          </Heading>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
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
      </Container>
    </section>
  );
}
