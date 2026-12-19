import * as React from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { cn } from "@/lib/utils";

export interface FaqItem {
  /** Question shown on the row that opens the answer. */
  question: string;
  /** Answer shown when the row is open. */
  answer: React.ReactNode;
}

export interface Faq2Props {
  /** Heading on the left. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Link under the text, such as a way to ask more. `false` hides it. Shows a sample link when left out. */
  contact?: { label: string; href: string } | false;
  /** Questions and answers on the right. Each item is described below. Shows sample questions when left out. */
  items?: FaqItem[];
  /**
   * Opening one question closes the one that was open.
   * @defaultValue true
   */
  exclusive?: boolean;
  /** Classes added to the section. */
  className?: string;
}

const sampleItems: FaqItem[] = [
  {
    question: "How long do I have access?",
    answer: "For as long as the product exists, including every future update.",
  },
  {
    question: "Can I get a refund?",
    answer: "Yes. Write to us within 30 days of buying and we'll refund you in full.",
  },
  { question: "Do I need any experience?", answer: "No. Everything starts from the basics and builds step by step." },
  {
    question: "Can I use it on my phone?",
    answer: "Yes. It works in any modern browser on phones, tablets and computers.",
  },
  {
    question: "Do you offer team pricing?",
    answer: "Yes. Write to us with the size of your team and we'll send a quote.",
  },
];

export function Faq2({
  title = "Frequently asked questions",
  description = "Everything you need to know before you start.",
  contact = { label: "Still have questions? Contact us", href: "#" },
  items = sampleItems,
  exclusive = true,
  className,
}: Faq2Props) {
  const group = React.useId();
  return (
    <section id="faq" data-slot="faq" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container className="grid gap-10 lg:grid-cols-[2fr_3fr] lg:gap-16">
        <div className="flex flex-col items-start gap-4">
          <Heading className="text-balance">{title}</Heading>
          {description && <p className="text-muted-foreground">{description}</p>}
          {contact && (
            <a
              href={contact.href}
              className="text-sm font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground"
            >
              {contact.label}
            </a>
          )}
        </div>
        <Accordion>
          {items.map((item) => (
            <AccordionItem key={item.question} name={exclusive ? group : undefined}>
              <AccordionTrigger>{item.question}</AccordionTrigger>
              <AccordionContent>{item.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Container>
    </section>
  );
}
