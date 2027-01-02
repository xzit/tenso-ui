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

export type Selection = Record<string, string>;

/** The variant with every picked choice, if there is one. */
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

export interface ProductData {
  /** Choices such as color and size. */
  options: ProductOption[];
  /** Price and stock of each combination of choices. Without them, every choice can be bought at the same price. */
  variants?: ProductVariant[];
  /** Ways to pay, such as once, every month or every year. The first one starts picked. */
  plans?: ProductPlan[];
}

/** What is picked, and what it leads to. */
export interface Product extends ProductData {
  selection: Selection;
  variant?: ProductVariant;
  plan?: ProductPlan;
}

/** The product with the choices it starts with: the first of each option, or the first variant in stock. */
export function getProduct({ options, variants, plans }: ProductData): Product {
  const selection: Selection = {
    ...Object.fromEntries(options.map((option) => [option.name, option.values[0] ?? ""])),
    ...(variants?.find((variant) => variant.available !== false) ?? variants?.[0])?.options,
  };
  const variant = variants && findVariant(variants, selection);
  return { options, variants, plans, selection, variant, plan: findPlan(plans, variant).plan };
}

/** Whether the picked choices can't be bought. */
export function isSoldOut(variants: ProductVariant[] | undefined, variant: ProductVariant | undefined) {
  return variants !== undefined && (!variant || variant.available === false);
}
