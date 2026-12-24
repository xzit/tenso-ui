import * as React from "react";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Field } from "@/components/ui/field";
import { Heading } from "@/components/ui/heading";
import { IconBox } from "@/components/ui/icon-box";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export interface ContactDetail {
  /** What the detail is, such as `"Email"`. */
  label: string;
  /** The detail as shown, such as an address or a number. */
  value: string;
  /** Makes the value a link, such as `"mailto:hello@example.com"` or `"tel:+15550100"`. */
  href?: string;
  /** Icon before the detail, in a tinted box. Pass your own SVG or icon component. Without it the detail has no icon. */
  icon?: React.ReactNode;
}

export type ContactErrors = Partial<Record<"name" | "email" | "message", string>>;
export type ContactValues = Partial<Record<"name" | "email" | "message", string>>;

export interface Contact2Props {
  /** Heading on the left. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Ways to reach you, under the text. Each detail is described below. Shows email, phone and address when left out. */
  details?: ContactDetail[];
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

const iconClass = "size-5 shrink-0";
const strokeProps = {
  "aria-hidden": true,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  className: iconClass,
} as const;

const sampleDetails: ContactDetail[] = [
  {
    label: "Email",
    value: "hello@example.com",
    href: "mailto:hello@example.com",
    icon: (
      <svg {...strokeProps}>
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
      </svg>
    ),
  },
  {
    label: "Phone",
    value: "+1 (555) 000-0000",
    href: "tel:+15550000000",
    icon: (
      <svg {...strokeProps}>
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
      </svg>
    ),
  },
  {
    label: "Office",
    value: "123 Main Street, City",
    icon: (
      <svg {...strokeProps}>
        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
        <circle cx="12" cy="10" r="3" />
      </svg>
    ),
  },
];

export function Contact2({
  title = "Let's talk",
  description = "Have a question or a project in mind? Send us a message and we'll get back to you within one business day.",
  details = sampleDetails,
  buttonLabel = "Send message",
  action,
  errors,
  values,
  children,
  className,
}: Contact2Props) {
  return (
    <section
      id="contact"
      data-slot="contact"

      className={cn("w-full bg-background py-16 md:py-24", className)}
    >
      <Container className="grid gap-12 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col gap-8">
          <div className="flex flex-col gap-4">
            <Heading className="text-balance">{title}</Heading>
            {description && <p className="text-muted-foreground">{description}</p>}
          </div>
          {details.length > 0 && (
            <ul className="flex flex-col gap-5">
              {details.map((detail) => (
                <li key={detail.label} className="flex gap-4">
                  {detail.icon && <IconBox>{detail.icon}</IconBox>}
                  <div className="flex flex-col">
                    <p className="text-sm text-muted-foreground">{detail.label}</p>
                    <p className="font-medium text-foreground">
                      {detail.href ? (
                        <a href={detail.href} className="underline-offset-4 hover:underline">
                          {detail.value}
                        </a>
                      ) : (
                        detail.value
                      )}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        {/* A URL needs POST, or the browser puts the fields in the query string. A server action
            posts on its own, and React rejects a method next to it. */}
        <form
          action={action}
          method={typeof action === "string" ? "post" : undefined}
          className="flex flex-col gap-5 rounded-xl border border-border p-6 shadow-(--surface-shadow) sm:p-8 bg-surface"
        >
          <Field label="Name" error={errors?.name}>
            <Input name="name" autoComplete="name" required defaultValue={values?.name} />
          </Field>
          <Field label="Email" error={errors?.email}>
            <Input name="email" type="email" autoComplete="email" required defaultValue={values?.email} />
          </Field>
          <Field label="Message" error={errors?.message}>
            <Textarea name="message" rows={5} required defaultValue={values?.message} />
          </Field>
          {children}
          <Button type="submit" className="w-full">
            {buttonLabel}
          </Button>
        </form>
      </Container>
    </section>
  );
}
