import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Media, type MediaSource } from "@/components/ui/media";
import { cn } from "@/lib/utils";

export interface BlogPostSummary {
  /** Title of the post. */
  title: string;
  /** Short summary under the title. */
  excerpt: string;
  /** URL of the post. The whole card links to it. */
  href: string;
  /** Shown as a badge above the title. */
  category?: string;
  /** Publish date, as text. */
  date?: string;
  /** Reading time, as text, such as `"5 min read"`. */
  readingTime?: string;
  /** Cover image at the top of the card: `{ src, alt }`, or an element of your own. Shows a placeholder when left out. */
  image?: MediaSource;
}

export interface BlogList1Props {
  /** Small label above the heading. Shows sample text when left out. */
  eyebrow?: string;
  /** Heading of the section. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Posts shown as cards. Each post is described below. Shows sample posts when left out. */
  posts?: BlogPostSummary[];
  /** Link to the full blog, shown under the cards. Shows a sample link when left out. */
  viewAll?: { label: string; href: string };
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
  className,
}: BlogList1Props) {
  return (
    <section
      id="blog"
      data-slot="blog-list"

      className={cn("w-full bg-background py-16 md:py-24", className)}
    >
      <Container>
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
        <ul className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <li key={post.title} className="flex">
              <Card className="relative w-full gap-5 overflow-hidden p-0">
                <Media source={post.image} className="rounded-none border-0 border-b" />
                <CardHeader className="px-6">
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    {post.category && <Badge>{post.category}</Badge>}
                    {post.readingTime && <span>{post.readingTime}</span>}
                  </div>
                  <CardTitle>
                    <a href={post.href} className="after:absolute after:inset-0">
                      {post.title}
                    </a>
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-6">
                  <CardDescription>{post.excerpt}</CardDescription>
                </CardContent>
                {post.date && (
                  <CardFooter className="px-6 pb-6 text-xs text-muted-foreground">
                    <time>{post.date}</time>
                  </CardFooter>
                )}
              </Card>
            </li>
          ))}
        </ul>
        {viewAll && (
          <ButtonLink href={viewAll.href} variant="outline" className="mt-10 md:hidden">
            {viewAll.label}
          </ButtonLink>
        )}
      </Container>
    </section>
  );
}
