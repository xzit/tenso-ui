import * as React from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { cn } from "@/lib/utils";

export interface FaqItem {
  /** Question shown on the card that opens the answer. */
  question: string;
  /** Answer shown when the card is open. */
  answer: React.ReactNode;
}

export interface Faq3Props {
  /** Heading of the section. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Questions and answers, each in its own card. Each item is described below. Shows sample questions when left out. */
  items?: FaqItem[];
  /**
   * Opening one question closes the one that was open.
   * @defaultValue false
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

export function Faq3({
  title = "Questions? We have answers",
  description = "Can't find what you're looking for? Write to us any time.",
  items = sampleItems,
  exclusive = false,
  className,
}: Faq3Props) {
  const group = React.useId();
  return (
    <section id="faq" data-slot="faq" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container size="sm" className="flex flex-col gap-10">
        <div className="flex flex-col gap-4 text-center">
          <Heading className="text-balance">{title}</Heading>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        <Accordion className="gap-3 divide-y-0 border-y-0">
          {items.map((item) => (
            <AccordionItem
              key={item.question}
              name={exclusive ? group : undefined}
              className={cn("rounded-xl border border-border px-5 shadow-(--surface-shadow)", "bg-surface")}
            >
              <AccordionTrigger>{item.question}</AccordionTrigger>
              <AccordionContent>{item.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Container>
    </section>
  );
}
