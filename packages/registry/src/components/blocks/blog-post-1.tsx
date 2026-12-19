import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Placeholder } from "@/components/ui/placeholder";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export interface BlogPost1Props {
  /** Title of the post. Shows sample text when left out. */
  title?: string;
  /** Category shown above the title. Shows sample text when left out. */
  category?: string;
  /** Author name. Shows sample text when left out. */
  author?: string;
  /** Publish date, as text. Shows sample text when left out. */
  date?: string;
  /** Reading time, as text. Shows sample text when left out. */
  readingTime?: string;
  /** Cover image under the header. Shows a placeholder when left out. */
  cover?: React.ReactNode;
  /**
   * Link back to the list of posts, above the title.
   * @defaultValue { label: "All posts", href: "#blog" }
   */
  back?: { label: string; href: string };
  /** Body of the post. Headings, lists and quotes get prose styles. Shows a sample article when left out. */
  children?: React.ReactNode;
  /** Classes added to the article. */
  className?: string;
}

const sampleBody = (
  <>
    <p>
      Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse varius enim in eros elementum tristique. Duis
      cursus, mi quis viverra ornare, eros dolor interdum nulla, ut commodo diam libero vitae erat.
    </p>
    <h2>Section heading</h2>
    <p>
      Aenean faucibus nibh et justo cursus id rutrum lorem imperdiet. Nunc ut sem vitae risus tristique posuere. Morbi
      sed imperdiet in ipsum, adipiscing elit dui lectus.
    </p>
    <ul>
      <li>Lorem ipsum dolor sit amet</li>
      <li>Consectetur adipiscing elit</li>
      <li>Suspendisse varius enim in eros</li>
    </ul>
    <blockquote>“Quote goes here. Lorem ipsum dolor sit amet, consectetur adipiscing elit.”</blockquote>
    <h3>Subheading</h3>
    <p>
      Morbi sed imperdiet in ipsum, adipiscing elit dui lectus. Tellus id scelerisque est ultricies ultricies. Duis est
      sit sed leo nisl, blandit elit sagittis.
    </p>
  </>
);

export function BlogPost1({
  title = "Blog title heading will go here",
  category = "Category",
  author = "Full name",
  date = "Jan 11, 2027",
  readingTime = "5 min read",
  cover = <Placeholder className="aspect-video" />,
  back = { label: "All posts", href: "#blog" },
  children = sampleBody,
  className,
}: BlogPost1Props) {
  return (
    <article data-slot="blog-post" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container size="sm" className="flex flex-col gap-8">
        <div className="flex flex-col items-start gap-5">
          {back && (
            <ButtonLink href={back.href} variant="link" size="sm" className="px-0">
              ← {back.label}
            </ButtonLink>
          )}
          {category && <Badge>{category}</Badge>}
          <Heading as="h1" size="display" className="text-balance">
            {title}
          </Heading>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            {author && <span className="font-medium text-foreground">{author}</span>}
            {date && <time>{date}</time>}
            {readingTime && <span>{readingTime}</span>}
          </div>
        </div>
        {cover}
        <div
          data-slot="prose"
          className={cn(
            "text-base leading-7 text-foreground",
            "[&_p]:mt-5 [&_p]:text-muted-foreground [&>:first-child]:mt-0",
            "[&_h2]:mt-10 [&_h2]:font-heading [&_h2]:text-2xl [&_h2]:font-(--heading-weight) [&_h2]:tracking-(--heading-tracking)",
            "[&_h3]:mt-8 [&_h3]:font-heading [&_h3]:text-xl [&_h3]:font-(--heading-weight) [&_h3]:tracking-(--heading-tracking)",
            "[&_ul]:mt-5 [&_ul]:list-disc [&_ul]:ps-6 [&_ol]:mt-5 [&_ol]:list-decimal [&_ol]:ps-6 [&_li]:mt-2 [&_li]:text-muted-foreground",
            "[&_blockquote]:mt-8 [&_blockquote]:border-s-2 [&_blockquote]:border-border [&_blockquote]:ps-5 [&_blockquote]:text-lg [&_blockquote]:italic",
            "[&_a]:underline [&_a]:underline-offset-4",
          )}
        >
          {children}
        </div>
        <Separator />
        <div className="flex items-center gap-4">
          <div aria-hidden="true" className="size-12 rounded-full bg-muted" />
          <div className="text-sm">
            <p className="font-medium text-foreground">{author}</p>
            <p className="text-muted-foreground">{date}</p>
          </div>
        </div>
      </Container>
    </article>
  );
}
