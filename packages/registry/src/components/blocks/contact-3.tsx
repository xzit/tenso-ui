import * as React from "react";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { IconBox } from "@/components/ui/icon-box";
import { Placeholder } from "@/components/ui/placeholder";
import { cn } from "@/lib/utils";

export interface ContactChannel {
  /** Heading of the card, such as `"Sales"`. */
  title: string;
  /** Text under the heading. */
  description?: string;
  /** Link at the bottom of the card, such as an email address or a phone number. */
  link: { label: string; href: string };
  /** Icon at the top of the card, in a tinted box. Pass your own SVG or icon component. Without it the card has no icon. */
  icon?: React.ReactNode;
}

export interface Contact3Props {
  /** Small label above the heading. Shows sample text when left out. */
  eyebrow?: string;
  /** Heading of the section. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Ways to reach you, as cards. Each channel is described below. Shows three sample channels when left out. */
  channels?: ContactChannel[];
  /** Map or image under the cards, such as an embedded map. Shows a placeholder when left out; pass `null` to hide it. */
  media?: React.ReactNode;
  /** Classes added to the section. */
  className?: string;
}

const strokeProps = {
  "aria-hidden": true,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const sampleChannels: ContactChannel[] = [
  {
    title: "Sales",
    description: "Questions about plans, pricing or a custom quote.",
    link: { label: "sales@example.com", href: "mailto:sales@example.com" },
    icon: (
      <svg {...strokeProps}>
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
      </svg>
    ),
  },
  {
    title: "Support",
    description: "Help with your account, orders or anything that isn't working.",
    link: { label: "support@example.com", href: "mailto:support@example.com" },
    icon: (
      <svg {...strokeProps}>
        <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
      </svg>
    ),
  },
  {
    title: "Visit us",
    description: "Monday to Friday, 9 AM to 5 PM.",
    link: { label: "123 Main Street, City", href: "#" },
    icon: (
      <svg {...strokeProps}>
        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
        <circle cx="12" cy="10" r="3" />
      </svg>
    ),
  },
];

export function Contact3({
  eyebrow = "Contact",
  title = "We're here to help",
  description = "Choose the best way to reach us and we'll get back to you soon.",
  channels = sampleChannels,
  media = <Placeholder className="aspect-21/9" />,
  className,
}: Contact3Props) {
  return (
    <section
      id="contact"
      data-slot="contact"

      className={cn("w-full bg-background py-16 md:py-24", className)}
    >
      <Container className="flex flex-col gap-12">
        <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
          {eyebrow && <p className="text-sm font-medium text-muted-foreground">{eyebrow}</p>}
          <Heading className="text-balance">{title}</Heading>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        <ul className="grid gap-6 md:grid-cols-3">
          {channels.map((channel) => (
            <li
              key={channel.title}
              className={"flex flex-col gap-4 rounded-xl border border-border p-6 shadow-(--surface-shadow) bg-surface"}
            >
              {channel.icon && <IconBox>{channel.icon}</IconBox>}
              <div className="flex flex-col gap-1.5">
                <Heading as="h3" className="text-lg">
                  {channel.title}
                </Heading>
                {channel.description && <p className="text-sm text-muted-foreground">{channel.description}</p>}
              </div>
              <a
                href={channel.link.href}
                className="mt-auto text-sm font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground"
              >
                {channel.link.label}
              </a>
            </li>
          ))}
        </ul>
        {media}
      </Container>
    </section>
  );
}
