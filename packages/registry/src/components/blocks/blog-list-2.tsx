import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Placeholder } from "@/components/ui/placeholder";
import { cn } from "@/lib/utils";

export interface BlogPostSummary {
  /** Title of the post. */
  title: string;
  /** Short summary under the title. Shown on the featured post only. */
  excerpt?: string;
  /** URL of the post. The whole item links to it. */
  href: string;
  /** Shown as a badge above the title. */
  category?: string;
  /** Publish date, as text. */
  date?: string;
  /** Cover image. It fills its box, so give it `size-full object-cover`. Shows a placeholder when left out. */
  image?: React.ReactNode;
}

export interface BlogList2Props {
  /** Heading of the section. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Posts, newest first. The first one is featured large and the rest are listed beside it. Each post is described below. Shows four sample posts when left out. */
  posts?: BlogPostSummary[];
  /** Classes added to the section. */
  className?: string;
}

const samplePosts: BlogPostSummary[] = Array.from({ length: 4 }, (_, i) => ({
  title: i === 0 ? "A featured story that deserves the spotlight" : `Blog post title goes here ${i + 1}`,
  excerpt: "A short summary of the post that makes people want to read the rest of it.",
  href: "#",
  category: "Category",
  date: "Jan 11, 2027",
}));

function Meta({ post }: { post: BlogPostSummary }) {
  if (!post.category && !post.date) return null;
  return (
    <div className="flex items-center gap-3 text-xs text-muted-foreground">
      {post.category && <Badge>{post.category}</Badge>}
      {post.date && <time>{post.date}</time>}
    </div>
  );
}

export function BlogList2({
  title = "Latest from the blog",
  description = "Ideas, guides and news from our team.",
  posts = samplePosts,
  className,
}: BlogList2Props) {
  const [featured, ...rest] = posts;
  return (
    <section id="blog" data-slot="blog-list" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container className="flex flex-col gap-12">
        <div className="flex max-w-2xl flex-col gap-4">
          <Heading className="text-balance">{title}</Heading>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        {featured && (
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
            <article className="group relative flex flex-col gap-5">
              <div className="overflow-hidden rounded-lg">
                {featured.image ?? <Placeholder className="aspect-video" />}
              </div>
              <Meta post={featured} />
              <Heading as="h3" size="subtitle" className="text-balance">
                <a href={featured.href} className="after:absolute after:inset-0 group-hover:underline">
                  {featured.title}
                </a>
              </Heading>
              {featured.excerpt && <p className="text-muted-foreground">{featured.excerpt}</p>}
            </article>
            {rest.length > 0 && (
              <ul className="flex flex-col divide-y divide-border">
                {rest.map((post) => (
                  <li key={post.title} className="py-5 first:pt-0 last:pb-0">
                    <article className="group relative grid grid-cols-[8rem_1fr] items-center gap-5 sm:grid-cols-[10rem_1fr]">
                      <div className="overflow-hidden rounded-md">
                        {post.image ?? <Placeholder className="aspect-4/3 rounded-md" />}
                      </div>
                      <div className="flex flex-col gap-2">
                        <Meta post={post} />
                        <Heading as="h3" className="text-base sm:text-lg">
                          <a href={post.href} className="after:absolute after:inset-0 group-hover:underline">
                            {post.title}
                          </a>
                        </Heading>
                      </div>
                    </article>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Container>
    </section>
  );
}
