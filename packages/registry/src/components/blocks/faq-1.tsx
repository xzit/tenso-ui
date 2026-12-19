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

export interface Faq1Props {
  /** Heading of the section. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Questions and answers. Each item is described below. Shows sample questions when left out. */
  items?: FaqItem[];
  /**
   * Opening one question closes the one that was open.
   * @defaultValue true
   */
  exclusive?: boolean;
  /** Classes added to the section. */
  className?: string;
}

const sampleItems: FaqItem[] = Array.from({ length: 5 }, (_, i) => ({
  question: `Question text goes here ${i + 1}`,
  answer:
    "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse varius enim in eros elementum tristique. Duis cursus, mi quis viverra ornare.",
}));

export function Faq1({
  title = "FAQs",
  description = "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
  items = sampleItems,
  exclusive = true,
  className,
}: Faq1Props) {
  const group = React.useId();
  return (
    <section id="faq" data-slot="faq" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container size="sm" className="flex flex-col gap-10">
        <div className="flex flex-col gap-4 text-center">
          <Heading>{title}</Heading>
          {description && <p className="text-muted-foreground">{description}</p>}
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
