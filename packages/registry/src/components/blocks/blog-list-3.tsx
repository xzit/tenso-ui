import * as React from "react";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Placeholder } from "@/components/ui/placeholder";
import { cn } from "@/lib/utils";

export interface BlogPostSummary {
  /** Title of the post. */
  title: string;
  /** Short summary under the title. */
  excerpt?: string;
  /** URL of the post. The whole row links to it. */
  href: string;
  /** Shown above the title. */
  category?: string;
  /** Publish date, as text. */
  date?: string;
  /** Reading time, as text, such as `"5 min read"`. */
  readingTime?: string;
  /** Cover image on the side of the row. It fills its box, so give it `size-full object-cover`. Shows a placeholder when left out. */
  image?: React.ReactNode;
}

export interface BlogList3Props {
  /** Heading of the section. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Category links above the list, each with a `label`, an `href` and `current` on the one shown. An empty list hides them. Shows sample categories when left out. */
  categories?: { label: string; href: string; current?: boolean }[];
  /** Posts as rows, image on the side. Each post is described below. Shows four sample posts when left out. */
  posts?: BlogPostSummary[];
  /** Classes added to the section. */
  className?: string;
}

const samplePosts: BlogPostSummary[] = Array.from({ length: 4 }, (_, i) => ({
  title: `Blog post title goes here ${i + 1}`,
  excerpt: "A short summary of the post that makes people want to read the rest of it.",
  href: "#",
  category: "Category",
  date: "Jan 11, 2027",
  readingTime: "5 min read",
}));

const sampleCategories = [
  { label: "All", href: "#", current: true },
  { label: "Guides", href: "#" },
  { label: "News", href: "#" },
  { label: "Stories", href: "#" },
];

export function BlogList3({
  title = "Blog",
  description = "Guides, news and stories from our team.",
  categories = sampleCategories,
  posts = samplePosts,
  className,
}: BlogList3Props) {
  return (
    <section id="blog" data-slot="blog-list" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container size="lg" className="flex flex-col gap-10">
        <div className="flex flex-col gap-4">
          <Heading className="text-balance">{title}</Heading>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        {categories.length > 0 && (
          <nav aria-label="Categories">
            <ul className="flex flex-wrap gap-2">
              {categories.map((category) => (
                <li key={category.label}>
                  <a
                    href={category.href}
                    aria-current={category.current ? "page" : undefined}
                    className="inline-flex rounded-full border border-border px-3 py-1 text-sm text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
                  >
                    {category.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <ul className="flex flex-col divide-y divide-border border-y border-border">
          {posts.map((post) => (
            <li key={post.title} className="py-8">
              <article className="group relative grid gap-6 sm:grid-cols-[1fr_2fr] sm:gap-8">
                <div className="overflow-hidden rounded-lg">{post.image ?? <Placeholder className="aspect-4/3" />}</div>
                <div className="flex flex-col justify-center gap-3">
                  {post.category && <p className="text-sm font-medium text-muted-foreground">{post.category}</p>}
                  <Heading as="h3" className="text-xl text-balance sm:text-2xl">
                    <a href={post.href} className="after:absolute after:inset-0 group-hover:underline">
                      {post.title}
                    </a>
                  </Heading>
                  {post.excerpt && <p className="text-muted-foreground">{post.excerpt}</p>}
                  {(post.date || post.readingTime) && (
                    <p className="flex gap-3 text-sm text-muted-foreground">
                      {post.date && <time>{post.date}</time>}
                      {post.readingTime && <span>{post.readingTime}</span>}
                    </p>
                  )}
                </div>
              </article>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
