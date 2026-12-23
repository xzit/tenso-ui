import * as React from "react";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Field } from "@/components/ui/field";
import { Heading } from "@/components/ui/heading";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export type ContactErrors = Partial<Record<"name" | "email" | "message", string>>;
export type ContactValues = Partial<Record<"name" | "email" | "message", string>>;

export interface Contact1Props {
  /** Small label above the heading. Shows sample text when left out. */
  eyebrow?: string;
  /** Heading of the section. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /**
   * Label of the submit button.
   * @defaultValue "Send message"
   */
  buttonLabel?: string;
  /** URL or server action the form sends `name`, `email` and `message` to. A URL gets a POST request. Without it the form submits to the current page. */
  action?: React.ComponentProps<"form">["action"];
  /** What is wrong with each field, from your action, by `name`, `email` or `message`. Each one shows under its field. */
  errors?: ContactErrors;
  /** What each field starts with, by `name`, `email` or `message`. Give back what the reader wrote along with `errors`, because React empties the form after a server action. */
  values?: ContactValues;
  /** Your own content over the button, such as an `Alert` once the message is sent, or more fields. */
  children?: React.ReactNode;
  /** Classes added to the section. */
  className?: string;
}

export function Contact1({
  eyebrow = "Contact",
  title = "Get in touch",
  description = "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
  buttonLabel = "Send message",
  action,
  errors,
  values,
  children,
  className,
}: Contact1Props) {
  return (
    <section id="contact" data-slot="contact" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container size="sm" className="flex flex-col gap-10">
        <div className="flex flex-col items-center gap-4 text-center">
          {eyebrow && <p className="text-sm font-medium text-muted-foreground">{eyebrow}</p>}
          <Heading>{title}</Heading>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        {/* A URL needs POST, or the browser puts the fields in the query string. A server action
            posts on its own, and React rejects a method next to it. */}
        <form
          action={action}
          method={typeof action === "string" ? "post" : undefined}
          className="grid gap-6 sm:grid-cols-2"
        >
          <Field label="Name" error={errors?.name}>
            <Input name="name" autoComplete="name" required defaultValue={values?.name} />
          </Field>
          <Field label="Email" error={errors?.email}>
            <Input name="email" type="email" autoComplete="email" required defaultValue={values?.email} />
          </Field>
          <Field label="Message" error={errors?.message} className="sm:col-span-2">
            <Textarea
              name="message"
              rows={6}
              placeholder="Type your message..."
              required
              defaultValue={values?.message}
            />
          </Field>
          {children && <div className="flex flex-col gap-6 empty:hidden sm:col-span-2">{children}</div>}
          <Button type="submit" className="sm:col-span-2 sm:justify-self-center">
            {buttonLabel}
          </Button>
        </form>
      </Container>
    </section>
  );
}
