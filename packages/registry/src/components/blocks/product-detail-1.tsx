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
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { NumberField } from "@/components/ui/number-field";
import { Media, type MediaSource } from "@/components/ui/media";
import {
  type ProductOption,
  type ProductPlan,
  type ProductVariant,
  ProductForm,
  ProductOptions,
  ProductPlans,
  ProductPrice,
  ProductProvider,
  ProductSubmit,
  useProductVariant,
} from "@/components/ui/product-form";
import { cn } from "@/lib/utils";

export type { ProductOption, ProductPlan, ProductVariant };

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
  /** Images of the product: `{ src, alt }`, or elements of your own. The first one is shown large, all of them as thumbnails. Shows four placeholders when left out. */
  images?: MediaSource[];
  /** Choices such as color and size, each described below. Shows sample options when left out. */
  options?: ProductOption[];
  /** Price and stock of each combination of options, each described below. Leave it out when every choice costs the same and can be bought. */
  variants?: ProductVariant[];
  /** Ways to pay, such as once, every month or every year, each described below. Leave it out when there is only one. */
  plans?: ProductPlan[];
  /**
   * Heading of the plans.
   * @defaultValue "Purchase options"
   */
  plansLabel?: string;
  /** Fields of your own over the button, such as the text of an engraving. They are sent with the form. */
  children?: React.ReactNode;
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
  /**
   * Text of the button when the picked variant is out of stock.
   * @defaultValue "Sold out"
   */
  soldOutLabel?: string;
  /** Sent with the form as `product`, so your cart knows which product it is. */
  productId?: string;
  /** Where the form goes: a URL or a server action. A URL gets a POST request. It sends `product`, `variant`, each option by its `name`, `plan`, `quantity` and your own fields. */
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

/** Large image with thumbnails. Picking a variant with an image of its own shows it. */
function ProductGallery({ images }: { images: MediaSource[] }) {
  const variant = useProductVariant();
  const [active, setActive] = React.useState(variant?.image ?? 0);
  const [shownFor, setShownFor] = React.useState(variant?.id);
  if (variant?.id !== shownFor) {
    setShownFor(variant?.id);
    if (variant?.image !== undefined) setActive(variant.image);
  }
  return (
    <div data-slot="product-gallery" className="flex flex-col gap-4">
      <div>
        <Media source={images[active] ?? images[0]} className="aspect-square" />
      </div>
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
              <Media source={image} className="aspect-square" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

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
  images = Array.from<MediaSource>({ length: 4 }),
  options = sampleOptions,
  variants,
  plans,
  plansLabel = "Purchase options",
  children,
  quantity = true,
  addToCartLabel = "Add to cart",
  soldOutLabel = "Sold out",
  productId,
  action,
  highlights = ["Free shipping on orders over $50", "Free returns within 30 days"],
  className,
}: ProductDetail1Props) {
  return (
    <ProductProvider options={options} variants={variants} plans={plans}>
      <section data-slot="product-detail" className={cn("w-full bg-background py-12 md:py-16", className)}>
        <Container className="grid gap-10 md:grid-cols-2 md:gap-12 lg:gap-16">
          <ProductGallery images={images} />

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
              <ProductPrice price={price} compareAtPrice={compareAtPrice} />
            </div>

            {description && <p className="text-muted-foreground">{description}</p>}

            <ProductForm action={action} productId={productId}>
              <ProductOptions />
              <ProductPlans label={plansLabel} />
              {children}
              <div className="flex gap-3">
                {quantity && (
                  <NumberField name="quantity" min={1} defaultValue={1} aria-label="Quantity" className="h-12" />
                )}
                <ProductSubmit soldOutLabel={soldOutLabel} className="flex-1">
                  {addToCartLabel}
                </ProductSubmit>
              </div>
            </ProductForm>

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
    </ProductProvider>
  );
}
