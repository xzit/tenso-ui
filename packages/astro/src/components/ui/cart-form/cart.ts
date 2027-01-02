import type { HTMLAttributes } from "astro/types";
import type { MediaSource } from "@/components/ui/media.astro";
import type { SummaryRow } from "@/components/ui/summary.astro";

export interface CartItem {
  /** Sent with the line's form as `item`, so your cart knows which line changed. */
  id: string;
  /** Name of the product. */
  name: string;
  /** URL of the product page. */
  href?: string;
  /** Picked choices, such as `"Black / M"`. */
  variant?: string;
  /** Lines of text under the choices, such as `"Every month"` or `"Engraving: Ana"`. */
  details?: string[];
  /** Price of one, already formatted. */
  price: string;
  /** Price of one before a discount, shown struck through. */
  compareAtPrice?: string;
  /** Price of the whole line, already formatted. */
  total: string;
  /** How many are in the cart. */
  quantity: number;
  /** Most the reader can have, such as what is left in stock. */
  maxQuantity?: number;
  /** Short notice under the line, such as `"Only 3 left"`. */
  note?: string;
  /** Image of the product: `{ src, alt }`, or a component of your own. Shows a placeholder when left out. */
  image?: MediaSource;
}

export interface CartCodes {
  /** Label of the field. */
  label: string;
  /** Text of the button that sends the code. */
  applyLabel: string;
  /** Codes already applied, each with a button that removes it. */
  codes?: string[];
  /** Message under the field when the last code didn't work. */
  error?: string;
}

export interface CartEmptyContent {
  /** Text shown in place of the items. */
  text: string;
  /** Link to keep shopping, with a `label` and an `href`. */
  link?: { label: string; href: string };
}

/** What every cart block takes, so one can take the place of another. */
export interface CartProps {
  /** Heading of the cart. Pass an empty string when the dialog around it has its own title. Shows sample text when left out. */
  title?: string;
  /** Lines of the cart, each described below. An empty list shows `empty`. Shows sample items when left out. */
  items?: CartItem[];
  /** Amounts over the total, each described below. Shows sample rows when left out. */
  summary?: SummaryRow[];
  /** Total as text, already formatted. Shows a sample total when left out. */
  total?: string;
  /**
   * Label of the total.
   * @defaultValue "Total"
   */
  totalLabel?: string;
  /**
   * Where changes go: a URL or an Astro action, which gets a POST request. Every button sends an
   * `intent`: `increase`, `decrease` or `remove` with `item`, `add-discount` or `remove-discount` with `code`.
   */
  action?: HTMLAttributes<"form">["action"];
  /** Discount code field, described below. `null` hides it. Shows a sample field when left out. */
  discount?: CartCodes | null;
  /**
   * Text of the checkout button.
   * @defaultValue "Checkout"
   */
  checkoutLabel?: string;
  /** Where the checkout button goes: a URL or an Astro action, which gets a POST request. */
  checkoutAction?: HTMLAttributes<"form">["action"];
  /** URL of the checkout, when it's a plain link. Used in place of `checkoutAction`. */
  checkoutHref?: string;
  /**
   * `id` of the checkout form. A field of yours inside the cart with the same `form`, such as
   * `<Textarea name="note" form="checkout" />`, is sent with the checkout.
   */
  checkoutId?: string;
  /** Short line under the checkout button. Shows sample text when left out. */
  note?: string;
  /** What shows when there are no items, described below. Shows sample text when left out. */
  empty?: CartEmptyContent;
  /** Classes added to the section. */
  class?: string;
}
