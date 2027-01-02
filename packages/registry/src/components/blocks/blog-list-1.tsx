import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Media, type MediaSource } from "@/components/ui/media";
import { cn } from "@/lib/utils";

export interface BlogPostSummary {
  /** Title of the post. */
  title: string;
  /** Short summary under the title. */
  excerpt?: string;
  /** URL of the post. The whole item links to it. */
  href: string;
  /** Shown as a badge above the title. */
  category?: string;
  /** Publish date, as text. */
  date?: string;
  /** Reading time, as text, such as `"5 min read"`. */
  readingTime?: string;
  /** Cover image above the text: `{ src, alt }`, or an element of your own. Shows a placeholder when left out. */
  image?: MediaSource;
}

export interface BlogList1Props {
  /** Small label above the heading. Shows sample text when left out. */
  eyebrow?: string;
  /** Heading of the section. An empty string hides the whole heading area, for a page that already has a title. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Posts in the grid. Each post is described below. Shows sample posts when left out. */
  posts?: BlogPostSummary[];
  /** Link to the full blog, next to the heading. `false` hides it. Shows a sample link when left out. */
  viewAll?: { label: string; href: string } | false;
  /** Space under the grid, such as for a `Pagination`. */
  children?: ReactNode;
  /** Classes added to the section. */
  className?: string;
}

const samplePosts: BlogPostSummary[] = Array.from({ length: 3 }, (_, i) => ({
  title: `Blog title heading will go here ${i + 1}`,
  excerpt: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse varius enim in eros.",
  href: "#",
  category: "Category",
  date: "Jan 11, 2027",
  readingTime: "5 min read",
}));

export function BlogList1({
  eyebrow = "Blog",
  title = "Short heading goes here",
  description = "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
  posts = samplePosts,
  viewAll = { label: "View all", href: "#" },
  children,
  className,
}: BlogList1Props) {
  return (
    <section id="blog" data-slot="blog-list" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container className="flex flex-col gap-12">
        {title && (
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="flex max-w-2xl flex-col gap-4">
              {eyebrow && <p className="text-sm font-medium text-muted-foreground">{eyebrow}</p>}
              <Heading>{title}</Heading>
              {description && <p className="text-muted-foreground">{description}</p>}
            </div>
            {viewAll && (
              <ButtonLink href={viewAll.href} variant="outline" className="hidden md:inline-flex">
                {viewAll.label}
              </ButtonLink>
            )}
          </div>
        )}
        <ul className="grid gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <li key={post.title}>
              <article className="group relative flex flex-col gap-4">
                <Media source={post.image} />
                {(post.category || post.date || post.readingTime) && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    {post.category && <Badge>{post.category}</Badge>}
                    {post.date && <time>{post.date}</time>}
                    {post.readingTime && <span>{post.readingTime}</span>}
                  </div>
                )}
                <Heading as={title ? "h3" : "h2"} className="text-xl">
                  <a href={post.href} className="after:absolute after:inset-0 group-hover:underline">
                    {post.title}
                  </a>
                </Heading>
                {post.excerpt && <p className="text-sm text-muted-foreground">{post.excerpt}</p>}
              </article>
            </li>
          ))}
        </ul>
        {title && viewAll && (
          <ButtonLink href={viewAll.href} variant="outline" className="self-start md:hidden">
            {viewAll.label}
          </ButtonLink>
        )}
        {children}
      </Container>
    </section>
  );
}
