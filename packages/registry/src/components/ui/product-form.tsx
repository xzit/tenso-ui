"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

export interface ProductOption {
  /** Heading of the option, such as `"Color"`. */
  label: string;
  /** Name sent with the form, such as `"color"`. */
  name: string;
  /** Choices, shown as buttons. The first one starts picked, or the first one in stock when there are `variants`. */
  values: string[];
}

/** A way to pay for the product, such as once or every month. */
export interface ProductPlan {
  /** Sent with the form as `plan`. Give the same plan the same `id` in every variant, so it stays picked. */
  id: string;
  /** Name of the plan, such as `"One-time purchase"` or `"Every month"`. */
  label: string;
  /** Short text under the name, such as `"Save 10%. Cancel anytime."`. */
  note?: string;
  /** Price as text, already formatted. Uses the variant's price when left out. */
  price?: string;
  /** Price before a discount, shown struck through next to the price. */
  compareAtPrice?: string;
}

export interface ProductVariant {
  /** Sent with the form as `variant`. */
  id: string;
  /** The choice this variant has for each option, by the option's `name`, such as `{ color: "Black", size: "M" }`. */
  options: Record<string, string>;
  /** Price as text, already formatted. Uses the product's price when left out. */
  price?: string;
  /** Price before a discount, shown struck through next to the price. */
  compareAtPrice?: string;
  /**
   * Whether it can be bought. Leave it out when you don't track stock.
   * @defaultValue true
   */
  available?: boolean;
  /** Its own plans, when they or their prices aren't the product's. */
  plans?: ProductPlan[];
  /** Position of its image in the gallery, starting at 0. Only blocks with thumbnails switch to it. */
  image?: number;
}

type Selection = Record<string, string>;

/** The variant with every picked choice, if there is one. No React in here, so other frameworks can reuse it. */
export function findVariant(variants: ProductVariant[], selection: Selection) {
  return variants.find((variant) =>
    Object.entries(variant.options).every(
      ([name, value]) => selection[name] === undefined || selection[name] === value,
    ),
  );
}

/** The plans of the picked variant, and which one is picked: the same as before when it still has it, or else the first. */
export function findPlan(plans: ProductPlan[] | undefined, variant: ProductVariant | undefined, picked?: string) {
  const offered = variant?.plans ?? plans ?? [];
  return { plans: offered, plan: offered.find((plan) => plan.id === picked) ?? offered[0] };
}

/** Whether something in stock has this choice: with the other picked choices, only without them, or not at all. */
export function choiceState(variants: ProductVariant[], selection: Selection, name: string, value: string) {
  const inStock = variants.filter(
    (variant) => variant.available !== false && (variant.options[name] ?? value) === value,
  );
  if (inStock.length === 0) return "sold-out";
  return findVariant(inStock, { ...selection, [name]: value }) ? "available" : "elsewhere";
}

interface ProductContextValue {
  options: ProductOption[];
  variants?: ProductVariant[];
  selection: Selection;
  variant?: ProductVariant;
  select: (name: string, value: string) => void;
  plans: ProductPlan[];
  plan?: ProductPlan;
  selectPlan: (id: string) => void;
}

const ProductContext = React.createContext<ProductContextValue | null>(null);

function useProduct() {
  const context = React.use(ProductContext);
  if (!context) throw new Error("Product parts must be used inside <ProductProvider>");
  return context;
}

/** The variant that matches the picked choices, for parts of your own such as a gallery. */
export function useProductVariant() {
  return useProduct().variant;
}

export interface ProductProviderProps {
  /** Choices such as color and size. */
  options: ProductOption[];
  /** Price and stock of each combination of choices. Without them, every choice can be bought at the same price. */
  variants?: ProductVariant[];
  /** Ways to pay, such as once, every month or every year. The first one starts picked. */
  plans?: ProductPlan[];
  /** The parts, with any layout around them. */
  children?: React.ReactNode;
}

/** Holds the picked choices for the parts inside. It renders no element, so the parts can go anywhere in the layout. */
export function ProductProvider({ options, variants, plans, children }: ProductProviderProps) {
  const [selection, setSelection] = React.useState<Selection>(() => ({
    ...Object.fromEntries(options.map((option) => [option.name, option.values[0] ?? ""])),
    ...(variants?.find((variant) => variant.available !== false) ?? variants?.[0])?.options,
  }));
  const [pickedPlan, setPickedPlan] = React.useState<string>();
  const variant = variants && findVariant(variants, selection);
  const value = {
    options,
    variants,
    selection,
    variant,
    select: (name: string, choice: string) => setSelection((current) => ({ ...current, [name]: choice })),
    ...findPlan(plans, variant, pickedPlan),
    selectPlan: setPickedPlan,
  };
  return <ProductContext value={value}>{children}</ProductContext>;
}

export interface ProductPriceOwnProps {
  /** Price shown when the picked variant has none of its own. */
  price?: string;
  /** Price before a discount shown next to `price`. */
  compareAtPrice?: string;
}

export function ProductPrice({
  price,
  compareAtPrice,
  className,
  ...props
}: Omit<React.ComponentProps<"p">, "children"> & ProductPriceOwnProps) {
  const { variant, plan } = useProduct();
  const shown = plan?.price ? plan : variant?.price ? variant : { price, compareAtPrice };
  return (
    <p
      data-slot="product-form-price"
      aria-live="polite"
      className={cn("flex flex-wrap items-baseline gap-3 text-xl", className)}
      {...props}
    >
      <span className="font-medium text-foreground">{shown.price}</span>
      {shown.compareAtPrice && <s className="text-base text-muted-foreground">{shown.compareAtPrice}</s>}
    </p>
  );
}

export interface ProductFormOwnProps {
  /** Sent with the form as `product`. */
  productId?: string;
}

/** The form: sends `product`, `variant`, each option by its `name`, `plan` and any field you put inside. */
export function ProductForm({
  productId,
  action,
  className,
  children,
  onReset,
  ...props
}: React.ComponentProps<"form"> & ProductFormOwnProps) {
  const { variant } = useProduct();
  return (
    <form
      data-slot="product-form"
      action={action}
      // A URL needs POST, or the browser puts the fields in the query string. A server action posts on its own, and
      // React rejects a method next to it.
      method={typeof action === "string" ? "post" : undefined}
      // React resets a form after its server action, which would put the buttons back on the first choice.
      onReset={(event) => {
        event.preventDefault();
        onReset?.(event);
      }}
      className={cn("flex flex-col gap-6", className)}
      {...props}
    >
      {productId && <input type="hidden" name="product" value={productId} />}
      {variant && <input type="hidden" name="variant" value={variant.id} />}
      {children}
    </form>
  );
}

/** One row of buttons per option. A choice nobody can buy is disabled; one sold out only in this combination is not. */
export function ProductOptions() {
  const { options, variants, selection, select } = useProduct();
  return options.map((option) => (
    <fieldset key={option.name} data-slot="product-form-option">
      <legend className="mb-3 text-sm font-medium text-foreground">{option.label}</legend>
      <ToggleGroup
        name={option.name}
        value={selection[option.name]}
        onValueChange={(value) => select(option.name, value)}
      >
        {option.values.map((value) => {
          const state = variants ? choiceState(variants, selection, option.name, value) : "available";
          return (
            <ToggleGroupItem
              key={value}
              value={value}
              disabled={state === "sold-out"}
              data-stock={variants && state}
              className={cn(state !== "available" && "text-muted-foreground line-through")}
            >
              {value}
            </ToggleGroupItem>
          );
        })}
      </ToggleGroup>
    </fieldset>
  ));
}

export interface ProductPlansOwnProps {
  /**
   * Heading of the plans.
   * @defaultValue "Purchase options"
   */
  label?: string;
}

/** One row per plan, with its price. Nothing shows when the product has no plans. */
export function ProductPlans({
  label = "Purchase options",
  ...props
}: ProductPlansOwnProps & React.ComponentProps<"fieldset">) {
  const { plans, plan, selectPlan } = useProduct();
  if (!plan) return null;
  return (
    <fieldset data-slot="product-form-plans" {...props}>
      <legend className="mb-3 text-sm font-medium text-foreground">{label}</legend>
      <ToggleGroup name="plan" value={plan.id} onValueChange={selectPlan} className="flex-col">
        {plans.map((entry) => (
          <ToggleGroupItem
            key={entry.id}
            value={entry.id}
            className="h-auto w-full justify-between gap-4 rounded-[min(var(--radius-control),var(--radius-md))] py-3 whitespace-normal"
          >
            <span className="flex flex-col gap-0.5">
              <span className="font-medium">{entry.label}</span>
              {entry.note && <span className="text-muted-foreground">{entry.note}</span>}
            </span>
            {entry.price && (
              <span className="flex shrink-0 flex-wrap justify-end gap-x-2">
                {entry.compareAtPrice && <s className="text-muted-foreground">{entry.compareAtPrice}</s>}
                {entry.price}
              </span>
            )}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </fieldset>
  );
}

export interface ProductSubmitOwnProps {
  /** Text of the button when the picked choices can't be bought. */
  soldOutLabel?: string;
}

export function ProductSubmit({
  soldOutLabel = "Sold out",
  disabled,
  children,
  ...props
}: React.ComponentProps<typeof Button> & ProductSubmitOwnProps) {
  const { variants, variant } = useProduct();
  const soldOut = variants !== undefined && (!variant || variant.available === false);
  return (
    <Button type="submit" size="lg" disabled={disabled || soldOut} {...props}>
      {soldOut ? soldOutLabel : children}
    </Button>
  );
}
