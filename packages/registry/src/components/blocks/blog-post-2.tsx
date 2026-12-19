import * as React from "react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Placeholder } from "@/components/ui/placeholder";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export interface PostAuthor {
  /** Name of the author. */
  name: string;
  /** Role or short line under the name. */
  role?: string;
  /** A sentence or two about the author, shown in the box at the end. */
  bio?: string;
  /** Photo URL. Shows `initials` when left out. */
  image?: string;
  /** Shown in the avatar when there is no `image`. */
  initials?: string;
}

export interface BlogPost2Props {
  /** Title of the post. Shows sample text when left out. */
  title?: string;
  /** Lead paragraph under the title. Shows sample text when left out. */
  excerpt?: string;
  /** Category shown above the title. Shows sample text when left out. */
  category?: string;
  /** Author of the post, described below. Shows a sample author when left out. */
  author?: PostAuthor;
  /** Publish date, as text. Shows sample text when left out. */
  date?: string;
  /** Reading time, as text. Shows sample text when left out. */
  readingTime?: string;
  /** Wide cover image under the header. Shows a placeholder when left out. */
  cover?: React.ReactNode;
  /** Tags at the end of the post, each with a `label` and an `href`. An empty list hides them. Shows sample tags when left out. */
  tags?: { label: string; href: string }[];
  /** Body of the post. Headings, lists, quotes and links get long-form text styles. Shows a sample article when left out. */
  children?: React.ReactNode;
  /** Classes added to the article. */
  className?: string;
}

const sampleBody = (
  <>
    <p>
      Every good article starts with a clear idea. This first paragraph sets the scene and tells the reader what they
      will get from the rest of the post.
    </p>
    <h2>A section heading</h2>
    <p>
      Break long posts into short sections, each with a heading that says what it covers. Readers skim first and read
      second, so headings do a lot of work.
    </p>
    <ul>
      <li>Keep paragraphs short</li>
      <li>Use lists for steps and options</li>
      <li>Link to sources and related posts</li>
    </ul>
    <blockquote>“A quote from someone worth listening to, set apart from the text.”</blockquote>
    <h3>A smaller heading</h3>
    <p>End with what the reader should do next, such as try the idea, read a related post or get in touch.</p>
  </>
);

const prose = cn(
  "text-base leading-7 text-foreground",
  "[&_p]:mt-5 [&_p]:text-muted-foreground [&>:first-child]:mt-0",
  "[&_h2]:mt-10 [&_h2]:font-heading [&_h2]:text-2xl [&_h2]:font-(--heading-weight) [&_h2]:tracking-(--heading-tracking)",
  "[&_h3]:mt-8 [&_h3]:font-heading [&_h3]:text-xl [&_h3]:font-(--heading-weight) [&_h3]:tracking-(--heading-tracking)",
  "[&_ul]:mt-5 [&_ul]:list-disc [&_ul]:ps-6 [&_ol]:mt-5 [&_ol]:list-decimal [&_ol]:ps-6 [&_li]:mt-2 [&_li]:text-muted-foreground",
  "[&_blockquote]:mt-8 [&_blockquote]:border-s-2 [&_blockquote]:border-border [&_blockquote]:ps-5 [&_blockquote]:text-lg [&_blockquote]:italic",
  "[&_a]:underline [&_a]:underline-offset-4",
);

export function BlogPost2({
  title = "How to write a post people finish reading",
  excerpt = "A short lead paragraph that sums up the post in one or two sentences.",
  category = "Guides",
  author = {
    name: "Full name",
    role: "Writer",
    bio: "A sentence or two about the author and what they write about.",
    initials: "FN",
  },
  date = "Jan 11, 2027",
  readingTime = "5 min read",
  cover = <Placeholder className="aspect-21/9" />,
  tags = [
    { label: "Writing", href: "#" },
    { label: "Marketing", href: "#" },
  ],
  children = sampleBody,
  className,
}: BlogPost2Props) {
  return (
    <article data-slot="blog-post" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container size="sm" className="flex flex-col items-center gap-6 text-center">
        {category && <Badge>{category}</Badge>}
        <Heading as="h1" size="display" className="text-balance">
          {title}
        </Heading>
        {excerpt && <p className="text-lg text-muted-foreground">{excerpt}</p>}
        <div className="flex items-center gap-3 text-sm">
          <Avatar src={author.image} alt={author.image ? author.name : ""} fallback={author.initials} />
          <div className="flex flex-col items-start">
            <span className="font-medium text-foreground">{author.name}</span>
            <span className="flex gap-2 text-muted-foreground">
              {date && <time>{date}</time>}
              {date && readingTime && <span aria-hidden="true">·</span>}
              {readingTime && <span>{readingTime}</span>}
            </span>
          </div>
        </div>
      </Container>
      <Container className="mt-12">
        <div className="overflow-hidden rounded-xl">{cover}</div>
      </Container>
      <Container size="sm" className="mt-12 flex flex-col gap-10">
        <div data-slot="prose" className={prose}>
          {children}
        </div>
        {tags.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label="Tags">
            {tags.map((tag) => (
              <li key={tag.label}>
                <a
                  href={tag.href}
                  className="inline-flex rounded-full border border-border px-3 py-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  {tag.label}
                </a>
              </li>
            ))}
          </ul>
        )}
        <Separator />
        <div className="flex gap-4">
          <Avatar size="lg" src={author.image} alt={author.image ? author.name : ""} fallback={author.initials} />
          <div className="flex flex-col gap-1">
            <p className="font-medium text-foreground">{author.name}</p>
            {author.role && <p className="text-sm text-muted-foreground">{author.role}</p>}
            {author.bio && <p className="mt-2 text-sm text-muted-foreground">{author.bio}</p>}
          </div>
        </div>
      </Container>
    </article>
  );
}
