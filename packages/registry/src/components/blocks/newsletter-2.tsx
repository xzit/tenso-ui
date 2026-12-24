import * as React from "react";
import { Avatar, AvatarGroup } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Field } from "@/components/ui/field";
import { Heading } from "@/components/ui/heading";
import { IconBox } from "@/components/ui/icon-box";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface NewsletterReader {
  /** Reader's name, used as the image's alternative text. */
  name: string;
  /** Photo URL. Shows `initials` when left out. */
  image?: string;
  /** Shown when there is no photo. */
  initials?: string;
}

export interface Newsletter2Props {
  /** Icon above the heading. Shows a mail icon when left out; pass `null` to hide it. */
  icon?: React.ReactNode;
  /** Heading. Shows sample text when left out. */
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
  /** URL or server action the form sends its `email` field to. A URL gets a POST request. Without it the form submits to the current page. */
  action?: React.ComponentProps<"form">["action"];
  /** What is wrong with the email, from your action, such as `"This email is already subscribed."`. Shows under the field. */
  error?: string;
  /** What the field starts with. Give back what the reader wrote along with `error`, because React empties the form after a server action. */
  value?: string;
  /** A few readers shown as overlapping avatars under the form. Each reader is described below. Pass an empty list to hide them. */
  readers?: NewsletterReader[];
  /** Text next to the avatars. Shows sample text when left out. With an empty string and no `readers`, the row is hidden. */
  proof?: string;
  /** Classes added to the section. */
  className?: string;
}

const mailIcon = (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="size-6"
  >
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
  </svg>
);

const sampleReaders: NewsletterReader[] = [
  { name: "Reader one", initials: "AL" },
  { name: "Reader two", initials: "MR" },
  { name: "Reader three", initials: "JK" },
  { name: "Reader four", initials: "SO" },
];

export function Newsletter2({
  icon = mailIcon,
  title = "Get the best of the week in your inbox",
  description = "One short email every Friday with what we wrote, built and read. No spam, ever.",
  placeholder = "Enter your email",
  buttonLabel = "Subscribe",
  action,
  error,
  value,
  readers = sampleReaders,
  proof = "Join 12,000+ readers",
  className,
}: Newsletter2Props) {
  return (
    <section data-slot="newsletter" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container size="sm" className="flex flex-col items-center gap-6 text-center">
        {icon && (
          <IconBox size="lg" shape="circle">
            {icon}
          </IconBox>
        )}
        <div className="flex flex-col gap-3">
          <Heading className="text-balance">{title}</Heading>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        {/* A URL needs POST, or the browser puts the fields in the query string. A server action
            posts on its own, and React rejects a method next to it. */}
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
        {(readers.length > 0 || proof) && (
          <div className="flex items-center gap-3">
            {readers.length > 0 && (
              <AvatarGroup>
                {readers.map((reader) => (
                  <Avatar key={reader.name} size="sm" src={reader.image} alt={reader.name} fallback={reader.initials} />
                ))}
              </AvatarGroup>
            )}
            {proof && <p className="text-sm text-muted-foreground">{proof}</p>}
          </div>
        )}
      </Container>
    </section>
  );
}
