import * as React from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { AutoForm } from "@/components/ui/auto-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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

export interface ProductFilter {
  /** Heading of the group, such as `"Color"`. */
  title: string;
  /** Name sent with the form for every option ticked in this group, such as `"color"`. */
  name: string;
  /** Options of the group, each with a `label`, a `value`, an optional `count` of products and `checked` when ticked. */
  options: { label: string; value: string; count?: number; checked?: boolean }[];
  /**
   * Shows the group open.
   * @defaultValue false
   */
  open?: boolean;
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

export interface ProductList2Props {
  /** Heading of the section. Shows sample text when left out. */
  title?: string;
  /** Number of results, as text, shown over the grid, such as `"24 products"`. Shows sample text when left out. */
  resultCount?: string;
  /** Products shown in the grid. Each product is described below. Shows six sample products when left out. */
  products?: ProductSummary[];
  /** Filter groups in the sidebar, each described below. An empty list hides the sidebar. Shows sample groups when left out. */
  filters?: ProductFilter[];
  /**
   * Text of the button that sends the filters. The filters and the sort menu are one GET form,
   * so the page receives them as URL parameters, such as `?color=black&sort=newest`.
   * @defaultValue "Apply filters"
   */
  applyLabel?: string;
  /**
   * Sends the form as soon as a filter or the sort menu changes, without the button. The sort menu always does when there are no filters.
   * @defaultValue false
   */
  autoApply?: boolean;
  /** URL the filter form goes to. Leave it out to reload the same page with the new parameters. */
  action?: string;
  /** Options of the sort menu over the grid. An empty list hides the menu. Shows sample options when left out. */
  sortOptions?: SortOption[];
  /** Other URL parameters to keep when the form is sent, by name, such as the text of a search: `{ q: "shirt" }`. */
  params?: Record<string, string>;
  /** Page links under the grid. `false` hides them. Shows three sample pages when left out. */
  pagination?: ProductPagination | false;
  /** Classes added to the section. */
  className?: string;
}

const sampleProducts: ProductSummary[] = Array.from({ length: 6 }, (_, i) => ({
  name: `Product name ${i + 1}`,
  href: "#",
  price: "$48.00",
  subtitle: "Variant",
  ...(i === 1 ? { badge: "Sale", price: "$36.00", compareAtPrice: "$48.00" } : {}),
}));

const sampleFilters: ProductFilter[] = [
  {
    title: "Category",
    name: "category",
    open: true,
    options: [
      { label: "Category one", value: "one", count: 12, checked: true },
      { label: "Category two", value: "two", count: 8 },
      { label: "Category three", value: "three", count: 4 },
    ],
  },
  {
    title: "Color",
    name: "color",
    open: true,
    options: [
      { label: "Black", value: "black", count: 10 },
      { label: "White", value: "white", count: 7 },
      { label: "Sand", value: "sand", count: 3 },
    ],
  },
  {
    title: "Size",
    name: "size",
    options: [
      { label: "Small", value: "s" },
      { label: "Medium", value: "m" },
      { label: "Large", value: "l" },
    ],
  },
];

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

export function ProductList2({
  title = "Shop all",
  resultCount = "24 products",
  products = sampleProducts,
  filters = sampleFilters,
  applyLabel = "Apply filters",
  autoApply = false,
  action,
  params = {},
  sortOptions = sampleSortOptions,
  pagination = samplePagination,
  className,
}: ProductList2Props) {
  const formId = React.useId();
  const FilterForm = autoApply ? AutoForm : "form";
  return (
    <section data-slot="product-list" className={cn("w-full bg-background py-12 md:py-16", className)}>
      <Container>
        <Heading>{title}</Heading>

        <div
          className={cn("mt-8 grid gap-10", filters.length > 0 && "md:grid-cols-[14rem_1fr] lg:grid-cols-[16rem_1fr]")}
        >
          {filters.length > 0 && (
            <aside data-slot="product-filters" aria-label="Filters">
              <FilterForm id={formId} method="get" action={action} className="flex flex-col gap-4">
                <Accordion>
                  {filters.map((filter) => (
                    <AccordionItem key={filter.name} open={filter.open}>
                      <AccordionTrigger className="text-sm">{filter.title}</AccordionTrigger>
                      <AccordionContent>
                        <fieldset className="flex flex-col gap-3">
                          <legend className="sr-only">{filter.title}</legend>
                          {filter.options.map((option) => (
                            <label
                              key={option.value}
                              className="flex cursor-pointer items-center gap-3 text-foreground"
                            >
                              <Checkbox name={filter.name} value={option.value} defaultChecked={option.checked} />
                              <span className="flex-1">{option.label}</span>
                              {option.count !== undefined && (
                                <span className="text-muted-foreground">{option.count}</span>
                              )}
                            </label>
                          ))}
                        </fieldset>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
                {!autoApply && (
                  <Button type="submit" variant="outline">
                    {applyLabel}
                  </Button>
                )}
              </FilterForm>
            </aside>
          )}

          <div className="flex flex-col gap-8">
            {Object.entries(params).map(([name, value]) => (
              <input key={name} type="hidden" name={name} value={value} form={formId} />
            ))}
            <div className="flex flex-wrap items-center justify-between gap-4">
              {resultCount && <p className="text-sm text-muted-foreground">{resultCount}</p>}
              {/* With no sidebar there is no filter form, so the sort menu gets one of its own. */}
              {filters.length === 0 && sortOptions.length > 0 && <AutoForm id={formId} method="get" action={action} />}
              {sortOptions.length > 0 && (
                <Select
                  name="sort"
                  form={formId}
                  aria-label="Sort products"
                  defaultValue={sortOptions.find((option) => option.selected)?.value}
                  className="w-48"
                >
                  {sortOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              )}
            </div>

            <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-3">
              {products.map((product, index) => (
                <li key={`${product.href}-${index}`} className="relative flex flex-col gap-3">
                  <div className="relative">
                    <Media source={product.image} className="aspect-[3/4]" />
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
              <Pagination className="mt-4">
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
          </div>
        </div>
      </Container>
    </section>
  );
}
