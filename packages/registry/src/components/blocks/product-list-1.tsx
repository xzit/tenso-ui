import { AutoForm } from "@/components/ui/auto-form";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import {
  Pagination,
  PaginationItem,
  PaginationLink,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Media, type MediaSource } from "@/components/ui/media";
import { Select } from "@/components/ui/select";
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

export interface SortOption {
  /** Text of the option. */
  label: string;
  /** Value sent as `sort` when the option is picked. */
  value: string;
  /** Marks the option the page is sorted by now. The first one shows when none is marked. */
  selected?: boolean;
}

export interface ProductPagination {
  /** Page links, each with a `label`, an `href` and `current` on the page shown. */
  pages: { label: string; href: string; current?: boolean }[];
  /** URL of the previous page. Leave it out on the first page. */
  previousHref?: string;
  /** URL of the next page. Leave it out on the last page. */
  nextHref?: string;
}

export interface ProductList1Props {
  /** Heading of the section. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Products shown in the grid. Each product is described below. Shows eight sample products when left out. */
  products?: ProductSummary[];
  /** Options of the sort menu next to the heading. Picking one reloads the page with it in the URL, such as `?sort=newest`. An empty list hides the menu. Shows sample options when left out. */
  sortOptions?: SortOption[];
  /** URL the sort menu goes to. Leave it out to reload the same page. */
  action?: string;
  /** Other URL parameters to keep when the form is sent, by name, such as the text of a search: `{ q: "shirt" }`. */
  params?: Record<string, string>;
  /** Page links under the grid. `false` hides them. Shows three sample pages when left out. */
  pagination?: ProductPagination | false;
  /** Classes added to the section. */
  className?: string;
}

const sampleProducts: ProductSummary[] = Array.from({ length: 8 }, (_, i) => ({
  name: `Product name ${i + 1}`,
  href: "#",
  price: "$48.00",
  subtitle: "Variant",
  ...(i === 0 ? { badge: "New" } : {}),
  ...(i === 2 ? { badge: "Sale", price: "$36.00", compareAtPrice: "$48.00" } : {}),
}));

const sampleSortOptions: SortOption[] = [
  { label: "Featured", value: "featured" },
  { label: "Newest", value: "newest" },
  { label: "Price: low to high", value: "price-asc" },
  { label: "Price: high to low", value: "price-desc" },
];

const samplePagination: ProductPagination = {
  pages: [
    { label: "1", href: "#", current: true },
    { label: "2", href: "#" },
    { label: "3", href: "#" },
  ],
  nextHref: "#",
};

export function ProductList1({
  title = "Shop all",
  description = "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
  products = sampleProducts,
  sortOptions = sampleSortOptions,
  action,
  params = {},
  pagination = samplePagination,
  className,
}: ProductList1Props) {
  return (
    <section data-slot="product-list" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container>
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="flex max-w-2xl flex-col gap-3">
            <Heading>{title}</Heading>
            {description && <p className="text-muted-foreground">{description}</p>}
          </div>
          {sortOptions.length > 0 && (
            <AutoForm method="get" action={action} className="flex items-center gap-2 sm:w-56">
              {Object.entries(params).map(([name, value]) => (
                <input key={name} type="hidden" name={name} value={value} />
              ))}
              <Select
                name="sort"
                aria-label="Sort products"
                defaultValue={sortOptions.find((option) => option.selected)?.value}
              >
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </AutoForm>
          )}
        </div>

        <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
          {products.map((product, index) => (
            <li key={`${product.href}-${index}`} className="relative flex flex-col gap-3">
              <div className="relative">
                <Media source={product.image} className="aspect-square" />
                {product.badge && (
                  <Badge variant="outline" className="absolute start-3 top-3 bg-background">
                    {product.badge}
                  </Badge>
                )}
              </div>
              <div className="flex flex-col gap-1 text-sm">
                <h3 className="font-medium text-foreground">
                  <a href={product.href} className="after:absolute after:inset-0">
                    {product.name}
                  </a>
                </h3>
                {product.subtitle && <p className="text-muted-foreground">{product.subtitle}</p>}
                <p className="flex flex-wrap items-baseline gap-2">
                  <span className="font-medium text-foreground">{product.price}</span>
                  {product.compareAtPrice && <s className="text-muted-foreground">{product.compareAtPrice}</s>}
                </p>
              </div>
            </li>
          ))}
        </ul>

        {pagination && (
          <Pagination className="mt-14">
            <PaginationList>
              {pagination.previousHref && (
                <PaginationItem>
                  <PaginationPrevious href={pagination.previousHref} />
                </PaginationItem>
              )}
              {pagination.pages.map((page) => (
                <PaginationItem key={page.label}>
                  <PaginationLink href={page.href} active={page.current}>
                    {page.label}
                  </PaginationLink>
                </PaginationItem>
              ))}
              {pagination.nextHref && (
                <PaginationItem>
                  <PaginationNext href={pagination.nextHref} />
                </PaginationItem>
              )}
            </PaginationList>
          </Pagination>
        )}
      </Container>
    </section>
  );
}
