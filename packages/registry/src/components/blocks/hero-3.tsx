import * as React from "react";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Field } from "@/components/ui/field";
import { Heading } from "@/components/ui/heading";
import { Input } from "@/components/ui/input";
import { Placeholder } from "@/components/ui/placeholder";
import { cn } from "@/lib/utils";

export interface Hero3Props {
  /** Main heading. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /**
   * Placeholder of the email field.
   * @defaultValue "Enter your email"
   */
  placeholder?: string;
  /**
   * Label of the submit button.
   * @defaultValue "Sign up"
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
  /** Fills the whole section behind the text. Shows a placeholder when left out. */
  background?: React.ReactNode;
  /** Classes added to the section. */
  className?: string;
}

export function Hero3({
  title = "Medium length hero headline goes here",
  description = "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse varius enim in eros elementum tristique.",
  placeholder = "Enter your email",
  buttonLabel = "Sign up",
  note = "By signing up you agree to our terms and conditions.",
  action,
  error,
  value,
  background = <Placeholder className="aspect-auto h-full rounded-none border-0" />,
  className,
}: Hero3Props) {
  return (
    <section data-slot="hero" className={cn("relative isolate w-full overflow-hidden bg-background", className)}>
      <div data-slot="hero-background" aria-hidden="true" className="absolute inset-0 -z-10">
        {background}
        <div className="absolute inset-0 bg-background/70" />
      </div>
      <Container className="flex min-h-[32rem] flex-col items-center justify-center gap-6 py-24 text-center md:min-h-[40rem]">
        <Heading as="h1" size="display" className="max-w-3xl text-balance">
          {title}
        </Heading>
        {description && <p className="max-w-2xl text-base text-muted-foreground sm:text-lg">{description}</p>}
        {/* A URL needs POST, or the browser puts the email in the query string. A server action posts on its own, and
            React rejects a method next to it. */}
        <form
          action={action}
          method={typeof action === "string" ? "post" : undefined}
          className="flex w-full max-w-md flex-col gap-3 text-start sm:flex-row sm:items-start"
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
      </Container>
    </section>
  );
}
