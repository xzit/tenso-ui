"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Placeholder } from "@/components/ui/placeholder";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

export interface ProductOption {
  /** Heading of the option, such as `"Color"`. */
  label: string;
  /** Name sent with the form, such as `"color"`. */
  name: string;
  /** Choices, shown as buttons. The first one starts picked. */
  values: string[];
}

export interface ProductDetail1Props {
  /** Trail of links to this product, each with a `label` and an `href`. The product name ends it. Shows a sample trail when left out. */
  breadcrumbs?: { label: string; href: string }[];
  /** Name of the product. Shows sample text when left out. */
  name?: string;
  /** Price as text, already formatted. Shows a sample price when left out. */
  price?: string;
  /** Price before a discount, shown struck through next to the price. */
  compareAtPrice?: string;
  /** Small label above the name, such as `"New"`. Shows a sample badge when left out. */
  badge?: string;
  /** Text under the price. Shows sample text when left out. */
  description?: string;
  /** Images of the product. The first one is shown large, all of them as thumbnails. Shows four placeholders when left out. */
  images?: React.ReactNode[];
  /** Choices such as color and size, each described below. Shows sample options when left out. */
  options?: ProductOption[];
  /**
   * Shows the quantity field next to the button.
   * @defaultValue true
   */
  quantity?: boolean;
  /**
   * Text of the button that sends the form.
   * @defaultValue "Add to cart"
   */
  addToCartLabel?: string;
  /** Sent with the form as `product`, so your cart knows which product it is. */
  productId?: string;
  /** Where the form goes: a URL or a server action. A URL gets a POST request. It sends `product`, each option by its `name` and `quantity`. */
  action?: React.ComponentProps<"form">["action"];
  /** Short lines under the button, such as shipping or returns. Shows sample lines when left out. */
  highlights?: string[];
  /** Classes added to the section. */
  className?: string;
}

const sampleOptions: ProductOption[] = [
  { label: "Color", name: "color", values: ["Black", "White", "Sand"] },
  { label: "Size", name: "size", values: ["S", "M", "L", "XL"] },
];

const checkIcon = (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="mt-0.5 size-4 shrink-0 text-primary-muted-foreground"
  >
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

export function ProductDetail1({
  breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Shop", href: "#shop" },
  ],
  name = "Product name",
  price = "$48.00",
  compareAtPrice,
  badge = "New",
  description = "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse varius enim in eros elementum tristique. Duis cursus, mi quis viverra ornare.",
  images = Array.from({ length: 4 }, (_, i) => <Placeholder key={i} className="aspect-square" />),
  options = sampleOptions,
  quantity = true,
  addToCartLabel = "Add to cart",
  productId,
  action,
  highlights = ["Free shipping on orders over $50", "Free returns within 30 days"],
  className,
}: ProductDetail1Props) {
  const [active, setActive] = React.useState(0);
  const quantityId = React.useId();
  return (
    <section data-slot="product-detail" className={cn("w-full bg-background py-12 md:py-16", className)}>
      <Container className="grid gap-10 md:grid-cols-2 md:gap-12 lg:gap-16">
        <div data-slot="product-gallery" className="flex flex-col gap-4">
          <div>{images[active] ?? images[0]}</div>
          {images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {images.map((image, index) => (
                <button
                  key={index}
                  type="button"
                  aria-label={`Show image ${index + 1}`}
                  aria-pressed={index === active}
                  onClick={() => setActive(index)}
                  className={cn(
                    "overflow-hidden rounded-lg opacity-60 transition-opacity hover:opacity-100 aria-pressed:opacity-100 aria-pressed:ring-2 aria-pressed:ring-primary",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_[data-slot=placeholder]_svg]:size-5",
                  )}
                >
                  {image}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-6">
          {breadcrumbs.length > 0 && (
            <Breadcrumb>
              <BreadcrumbList>
                {breadcrumbs.map((crumb) => (
                  <React.Fragment key={crumb.href}>
                    <BreadcrumbItem>
                      <BreadcrumbLink href={crumb.href}>{crumb.label}</BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                  </React.Fragment>
                ))}
                <BreadcrumbItem>
                  <BreadcrumbPage>{name}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          )}

          <div className="flex flex-col items-start gap-3">
            {badge && <Badge>{badge}</Badge>}
            <Heading as="h1">{name}</Heading>
            <p className="flex flex-wrap items-baseline gap-3 text-xl">
              <span className="font-medium text-foreground">{price}</span>
              {compareAtPrice && <s className="text-base text-muted-foreground">{compareAtPrice}</s>}
            </p>
          </div>

          {description && <p className="text-muted-foreground">{description}</p>}

          {/* A URL needs POST, or the browser puts the fields in the query string. A server action

              posts on its own, and React rejects a method next to it. */}

          <form
            action={action}
            method={typeof action === "string" ? "post" : undefined}
            className="flex flex-col gap-6"
          >
            {productId && <input type="hidden" name="product" value={productId} />}
            {options.map((option) => (
              <fieldset key={option.name}>
                <legend className="mb-3 text-sm font-medium text-foreground">{option.label}</legend>
                <ToggleGroup name={option.name} defaultValue={option.values[0]}>
                  {option.values.map((value) => (
                    <ToggleGroupItem key={value} value={value}>
                      {value}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </fieldset>
            ))}

            <div className="flex gap-3">
              {quantity && (
                <div className="w-20 shrink-0">
                  <Label htmlFor={quantityId} className="sr-only">
                    Quantity
                  </Label>
                  <Input
                    id={quantityId}
                    name="quantity"
                    type="number"
                    min={1}
                    defaultValue={1}
                    className="h-12 text-center"
                  />
                </div>
              )}
              <Button type="submit" size="lg" className="flex-1">
                {addToCartLabel}
              </Button>
            </div>
          </form>

          {highlights.length > 0 && (
            <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
              {highlights.map((line) => (
                <li key={line} className="flex gap-2">
                  {checkIcon}
                  {line}
                </li>
              ))}
            </ul>
          )}
        </div>
      </Container>
    </section>
  );
}
