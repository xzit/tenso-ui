import * as React from "react";
import { Avatar } from "@/components/ui/avatar";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Placeholder } from "@/components/ui/placeholder";
import { cn } from "@/lib/utils";

export interface ShareLink {
  /** Name of the network, used as the link's accessible name. */
  label: string;
  /** Share URL of the network for this post, built by you. */
  href: string;
  /** Icon of the network. Pass your own SVG or icon component. Shows the label as text when left out. */
  icon?: React.ReactNode;
}

export interface PostAuthor {
  /** Full name of the author. */
  name: string;
  /** Role shown under the name. */
  role?: string;
  /** Photo URL. Shows `initials` when left out. */
  image?: string;
  /** Shown in the avatar when there is no `image`. */
  initials?: string;
}

export interface BlogPost3Props {
  /** Title of the post. Shows sample text when left out. */
  title?: string;
  /** Category shown above the title. Shows sample text when left out. */
  category?: string;
  /** Author shown at the top of the sidebar. Its fields are described below. Shows a sample author when left out. */
  author?: PostAuthor;
  /** Publish date, as text. Shows sample text when left out. */
  date?: string;
  /** Reading time, as text. Shows sample text when left out. */
  readingTime?: string;
  /** Cover image above the body. Shows a placeholder when left out; pass `null` to hide it. */
  cover?: React.ReactNode;
  /** Share links in the sidebar. Each link is described below. An empty list hides them. Shows sample links when left out. */
  share?: ShareLink[];
  /**
   * Link back to the list of posts, above the title. `false` hides it.
   * @defaultValue { label: "All posts", href: "#blog" }
   */
  back?: { label: string; href: string } | false;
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
    <ol>
      <li>Start with the problem</li>
      <li>Show the solution step by step</li>
      <li>End with a clear next step</li>
    </ol>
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

const sampleShare: ShareLink[] = [
  { label: "Share on X", href: "#" },
  { label: "Share on LinkedIn", href: "#" },
  { label: "Share by email", href: "#" },
];

export function BlogPost3({
  title = "How to write a post people finish reading",
  category = "Guides",
  author = { name: "Full name", role: "Role, Company", initials: "FN" },
  date = "Jan 11, 2027",
  readingTime = "5 min read",
  cover = <Placeholder className="aspect-video" />,
  share = sampleShare,
  back = { label: "All posts", href: "#blog" },
  children = sampleBody,
  className,
}: BlogPost3Props) {
  return (
    <article data-slot="blog-post" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container className="flex flex-col gap-10">
        <header className="flex max-w-3xl flex-col items-start gap-5">
          {back && (
            <ButtonLink href={back.href} variant="link" size="sm" className="px-0">
              ← {back.label}
            </ButtonLink>
          )}
          {category && <p className="text-sm font-medium text-muted-foreground">{category}</p>}
          <Heading as="h1" size="display" className="text-balance">
            {title}
          </Heading>
        </header>
        <div className="grid gap-10 lg:grid-cols-[14rem_1fr] lg:gap-16">
          <aside className="flex flex-col gap-6 border-border lg:sticky lg:top-24 lg:self-start lg:border-e lg:pe-8">
            <div className="flex items-center gap-3">
              <Avatar src={author.image} alt={author.image ? author.name : ""} fallback={author.initials} />
              <div className="flex min-w-0 flex-col text-sm">
                <span className="font-medium text-foreground">{author.name}</span>
                {author.role && <span className="text-muted-foreground">{author.role}</span>}
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-4 text-sm lg:grid-cols-1">
              {date && (
                <div className="flex flex-col gap-0.5">
                  <dt className="text-muted-foreground">Published</dt>
                  <dd className="text-foreground">
                    <time>{date}</time>
                  </dd>
                </div>
              )}
              {readingTime && (
                <div className="flex flex-col gap-0.5">
                  <dt className="text-muted-foreground">Reading time</dt>
                  <dd className="text-foreground">{readingTime}</dd>
                </div>
              )}
            </dl>
            {share.length > 0 && (
              <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm lg:flex-col" aria-label="Share">
                {share.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      aria-label={link.icon ? link.label : undefined}
                      className="text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline [&_svg]:size-5"
                    >
                      {link.icon ?? link.label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </aside>
          <div className="flex min-w-0 max-w-2xl flex-col gap-10">
            {cover && <div className="overflow-hidden rounded-xl">{cover}</div>}
            <div data-slot="prose" className={prose}>
              {children}
            </div>
          </div>
        </div>
      </Container>
    </article>
  );
}
