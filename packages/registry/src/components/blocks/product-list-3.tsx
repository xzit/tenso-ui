import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Media, type MediaSource } from "@/components/ui/media";
import { cn } from "@/lib/utils";

export interface ProductSummary {
  /** Name of the product. */
  name: string;
  /** URL of the product page. The whole card links to it. */
  href: string;
  /** Price as text, already formatted, such as `"$48.00"`. */
  price: string;
  /** Price before a discount, shown struck through next to the price. */
  compareAtPrice?: string;
  /** Short line under the name, such as the color or the collection. */
  subtitle?: string;
  /** Small label over the image, such as `"New"` or `"Sale"`. */
  badge?: string;
  /** Image of the product: `{ src, alt }`, or an element of your own. Shows a placeholder when left out. */
  image?: MediaSource;
}

export interface ProductList3Props {
  /** Small label above the heading. Shows sample text when left out. */
  eyebrow?: string;
  /** Heading of the section. Shows sample text when left out. */
  title?: string;
  /** Products shown as cards: a row you swipe on phones, a grid of four on wide screens. Shows four sample products when left out. */
  products?: ProductSummary[];
  /** Link to the whole collection, next to the heading. Shows a sample link when left out. */
  viewAll?: { label: string; href: string };
  /** Classes added to the section. */
  className?: string;
}

const sampleProducts: ProductSummary[] = Array.from({ length: 4 }, (_, i) => ({
  name: `Product name ${i + 1}`,
  href: "#",
  price: "$48.00",
  subtitle: "Variant",
  ...(i === 0 ? { badge: "New" } : {}),
  ...(i === 3 ? { badge: "Sale", price: "$36.00", compareAtPrice: "$48.00" } : {}),
}));

export function ProductList3({
  eyebrow = "Featured",
  title = "You may also like",
  products = sampleProducts,
  viewAll = { label: "View all", href: "#" },
  className,
}: ProductList3Props) {
  return (
    <section data-slot="product-list" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container>
        <div className="flex items-end justify-between gap-6">
          <div className="flex flex-col gap-3">
            {eyebrow && <p className="text-sm font-medium text-muted-foreground">{eyebrow}</p>}
            <Heading>{title}</Heading>
          </div>
          {viewAll && (
            <ButtonLink href={viewAll.href} variant="link" className="px-0">
              {viewAll.label}
            </ButtonLink>
          )}
        </div>

        <ul
          className={cn(
            "-mx-4 mt-10 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6",
            "lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-6 lg:overflow-visible lg:px-0 lg:pb-0",
          )}
        >
          {products.map((product, index) => (
            <li key={`${product.href}-${index}`} className="flex w-64 shrink-0 snap-start lg:w-auto">
              <Card className="relative flex-1 gap-0 overflow-hidden p-0">
                <div className="relative">
                  <Media source={product.image} className="aspect-square rounded-none border-0 border-b" />
                  {product.badge && (
                    <Badge variant="outline" className="absolute start-3 top-3 bg-background">
                      {product.badge}
                    </Badge>
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-1 p-4 text-sm">
                  <h3 className="font-medium text-foreground">
                    <a href={product.href} className="after:absolute after:inset-0">
                      {product.name}
                    </a>
                  </h3>
                  {product.subtitle && <p className="text-muted-foreground">{product.subtitle}</p>}
                  <p className="mt-auto flex flex-wrap items-baseline gap-2 pt-2">
                    <span className="font-medium text-foreground">{product.price}</span>
                    {product.compareAtPrice && <s className="text-muted-foreground">{product.compareAtPrice}</s>}
                  </p>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
