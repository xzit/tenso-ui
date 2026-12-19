import * as React from "react";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { cn } from "@/lib/utils";

export interface LongFormSection {
  /** Heading of the section. */
  title: string;
  /** Anchor of the section, used in links such as `#your-rights`. Made from the title when left out. */
  id?: string;
  /** Body of the section: paragraphs, lists and links. Styled as long-form text. */
  content: React.ReactNode;
}

export interface LongForm2Props {
  /** Heading of the page. Shows sample text when left out. */
  title?: string;
  /** Line under the heading, such as the date of the last change. Shows sample text when left out. */
  updated?: string;
  /** Text before the first section. Shows sample text when left out. */
  intro?: React.ReactNode;
  /** Sections of the text, each described below. Shows five sample sections when left out. */
  sections?: LongFormSection[];
  /**
   * Heading of the list of sections in the sidebar.
   * @defaultValue "On this page"
   */
  indexTitle?: string;
  /** Classes added to the article. */
  className?: string;
}

const lorem =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse varius enim in eros elementum tristique. Duis cursus, mi quis viverra ornare, eros dolor interdum nulla, ut commodo diam libero vitae erat.";

const sampleSections: LongFormSection[] = [
  "Information we collect",
  "How we use your information",
  "Sharing your information",
  "Your rights",
  "Contact us",
].map((title, index) => ({
  title,
  content: (
    <>
      <p>{lorem}</p>
      {index === 0 ? (
        <ul>
          <li>Lorem ipsum dolor sit amet.</li>
          <li>Consectetur adipiscing elit.</li>
          <li>Suspendisse varius enim in eros.</li>
        </ul>
      ) : (
        <p>{lorem}</p>
      )}
    </>
  ),
}));

const sectionId = (section: LongFormSection) =>
  section.id ??
  section.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const prose = cn(
  "text-base leading-7 text-muted-foreground",
  "[&_p]:mt-4 [&>:first-child]:mt-0",
  "[&_h3]:mt-6 [&_h3]:font-heading [&_h3]:text-lg [&_h3]:font-(--heading-weight) [&_h3]:tracking-(--heading-tracking) [&_h3]:text-foreground",
  "[&_ul]:mt-4 [&_ul]:list-disc [&_ul]:ps-6 [&_ol]:mt-4 [&_ol]:list-decimal [&_ol]:ps-6 [&_li]:mt-2",
  "[&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4 [&_strong]:text-foreground",
);

export function LongForm2({
  title = "Privacy policy",
  updated = "Last updated: January 11, 2027",
  intro = lorem,
  sections = sampleSections,
  indexTitle = "On this page",
  className,
}: LongForm2Props) {
  return (
    <article data-slot="long-form" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container className="flex flex-col gap-12">
        <header className="flex max-w-3xl flex-col gap-3">
          <Heading as="h1" size="display" className="text-balance">
            {title}
          </Heading>
          {updated && <p className="text-sm text-muted-foreground">{updated}</p>}
        </header>
        <div className="grid gap-10 md:grid-cols-[14rem_1fr] lg:grid-cols-[16rem_1fr] lg:gap-16">
          <nav aria-label={indexTitle} data-slot="long-form-index" className="md:sticky md:top-8 md:self-start">
            <p className="text-sm font-medium text-foreground">{indexTitle}</p>
            <ol className="mt-3 flex flex-col gap-1 border-s border-border text-sm">
              {sections.map((section) => (
                <li key={sectionId(section)}>
                  <a
                    href={`#${sectionId(section)}`}
                    className="-ms-px block border-s border-transparent py-1 ps-4 text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
                  >
                    {section.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <div className="flex max-w-3xl flex-col gap-10">
            {intro && <div className={prose}>{typeof intro === "string" ? <p>{intro}</p> : intro}</div>}
            {sections.map((section) => (
              <section key={sectionId(section)} id={sectionId(section)} className="flex scroll-mt-24 flex-col gap-4">
                <Heading size="subtitle">{section.title}</Heading>
                <div className={prose}>{section.content}</div>
              </section>
            ))}
          </div>
        </div>
      </Container>
    </article>
  );
}
