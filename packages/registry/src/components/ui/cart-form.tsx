import * as React from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ItemDescription, ItemTitle } from "@/components/ui/item";
import type { MediaSource } from "@/components/ui/media";
import type { SummaryRow } from "@/components/ui/summary";
import { cn } from "@/lib/utils";

type FormAction = React.ComponentProps<"form">["action"];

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
  /** Image of the product: `{ src, alt }`, or an element of your own. Shows a placeholder when left out. */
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
   * Where changes go: a URL, which gets a POST request, or a server action. Every button sends an
   * `intent`: `increase`, `decrease` or `remove` with `item`, `add-discount` or `remove-discount` with `code`.
   */
  action?: React.ComponentProps<"form">["action"];
  /** Discount code field, described below. `null` hides it. Shows a sample field when left out. */
  discount?: CartCodes | null;
  /**
   * Text of the checkout button.
   * @defaultValue "Checkout"
   */
  checkoutLabel?: string;
  /** Where the checkout button goes: a URL, which gets a POST request, or a server action. */
  checkoutAction?: React.ComponentProps<"form">["action"];
  /** URL of the checkout, when it's a plain link. Used in place of `checkoutAction`. */
  checkoutHref?: string;
  /**
   * `id` of the checkout form. A field of yours inside the cart with the same `form`, such as
   * `<Textarea name="note" form="checkout" />`, is sent with the checkout.
   */
  checkoutId?: string;
  /** Short line under the checkout button. Shows sample text when left out. */
  note?: string;
  /** Your own controls over the total, such as a note for the order. */
  children?: React.ReactNode;
  /** What shows when there are no items, described below. Shows sample text when left out. */
  empty?: CartEmptyContent;
  /** Classes added to the section. */
  className?: string;
}

const removeIcon = (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5" />
  </svg>
);

/** A URL needs POST, or the browser puts the fields in the query string. React rejects a method next to a server action. */
const methodFor = (action: React.ComponentProps<"form">["action"]) => (typeof action === "string" ? "post" : undefined);

export interface CartLineProps {
  /** The line of the cart. */
  item: CartItem;
  /** Where the change goes: a URL, which gets a POST request, or a server action. */
  action?: FormAction;
}

const quantityButton =
  "flex h-full w-10 cursor-pointer items-center justify-center hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring active:bg-muted-hover disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4";

/**
 * The quantity of a line, between two buttons. They send `item` with `intent=decrease` or `intent=increase`, and not
 * the new number, so fast presses all count.
 */
export function CartQuantity({ item, action }: CartLineProps) {
  // Without an action there is nowhere to send a change, so the sample cart stays still.
  const type = action ? "submit" : "button";
  return (
    <form action={action} method={methodFor(action)}>
      <input type="hidden" name="item" value={item.id} />
      <div
        data-slot="cart-form-quantity"
        role="group"
        aria-label={`Quantity of ${item.name}`}
        className="inline-flex h-10 items-center overflow-hidden rounded-field border-(length:--border-width-control) border-field-edge border-b-field-bottom bg-field text-sm text-foreground"
      >
        <button
          type={type}
          name="intent"
          value="decrease"
          aria-label="Decrease"
          disabled={item.quantity <= 1}
          className={quantityButton}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M5 12h14" />
          </svg>
        </button>
        <output className="min-w-10 text-center tabular-nums">{item.quantity}</output>
        <button
          type={type}
          name="intent"
          value="increase"
          aria-label="Increase"
          disabled={item.maxQuantity !== undefined && item.quantity >= item.maxQuantity}
          className={quantityButton}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </div>
    </form>
  );
}

/** Sends `intent=remove` and `item`. */
export function CartRemove({ item, action }: CartLineProps) {
  return (
    <form action={action} method={methodFor(action)}>
      <input type="hidden" name="intent" value="remove" />
      <input type="hidden" name="item" value={item.id} />
      <Button type="submit" variant="ghost" size="icon" aria-label={`Remove ${item.name}`} className="-me-3">
        {removeIcon}
      </Button>
    </form>
  );
}

export interface CartItemTextProps {
  /** The line of the cart. */
  item: CartItem;
  /** Classes added to the price of one, such as the ones that hide it. */
  priceClassName?: string;
}

/** The text of a line: name, choices, details, price of one and notice. Goes inside `ItemContent`. */
export function CartItemText({ item, priceClassName }: CartItemTextProps) {
  return (
    <>
      <ItemTitle>{item.href ? <a href={item.href}>{item.name}</a> : item.name}</ItemTitle>
      {item.variant && <ItemDescription>{item.variant}</ItemDescription>}
      {item.details?.map((detail) => (
        <ItemDescription key={detail}>{detail}</ItemDescription>
      ))}
      <CartPrice item={item} className={priceClassName} />
      {item.note && <p className="text-primary-muted-foreground">{item.note}</p>}
    </>
  );
}

export interface CartPriceProps {
  /** The line of the cart. */
  item: CartItem;
  /** Classes added to the price. */
  className?: string;
}

/** The price of one, with the one before a discount. */
export function CartPrice({ item, className }: CartPriceProps) {
  return (
    <p data-slot="cart-form-price" className={cn("flex flex-wrap gap-2 text-muted-foreground", className)}>
      {item.price}
      {item.compareAtPrice && <s>{item.compareAtPrice}</s>}
    </p>
  );
}

export interface CartDiscountProps {
  /** The field and the codes, each described below. */
  discount: CartCodes;
  /** Where codes go: a URL, which gets a POST request, or a server action. */
  action?: FormAction;
}

/** Sends `intent=add-discount` or `intent=remove-discount`, with `code`. */
export function CartDiscount({ discount, action }: CartDiscountProps) {
  return (
    <div data-slot="cart-form-discount" className="flex flex-col gap-3">
      <form action={action} method={methodFor(action)}>
        <input type="hidden" name="intent" value="add-discount" />
        <Field
          label={discount.label}
          error={discount.error}
          end={
            <Button type="submit" variant="outline">
              {discount.applyLabel}
            </Button>
          }
        >
          <Input name="code" required autoComplete="off" />
        </Field>
      </form>
      {discount.codes && discount.codes.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {discount.codes.map((code) => (
            <li key={code}>
              <form action={action} method={methodFor(action)}>
                <input type="hidden" name="intent" value="remove-discount" />
                <input type="hidden" name="code" value={code} />
                <Button type="submit" variant="secondary" size="sm" aria-label={`Remove discount ${code}`}>
                  {code}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  >
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </Button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export interface CartCheckoutProps {
  /** Text of the button. */
  label: string;
  /** Where the button goes: a URL, which gets a POST request, or a server action. */
  action?: FormAction;
  /** URL of the checkout, when it's a plain link. Used in place of `action`. */
  href?: string;
  /** `id` of the form, for fields elsewhere on the page that set it as their `form`. */
  id?: string;
}

export function CartCheckout({ label, action, href, id }: CartCheckoutProps) {
  if (href) {
    return (
      <ButtonLink href={href} size="lg" className="w-full">
        {label}
      </ButtonLink>
    );
  }
  return (
    <form id={id} action={action} method={methodFor(action)}>
      <Button type="submit" size="lg" className="w-full">
        {label}
      </Button>
    </form>
  );
}

/** What shows in a cart with nothing in it. */
export function CartEmpty({ text, link }: CartEmptyContent) {
  return (
    <div
      data-slot="cart-form-empty"
      className="flex flex-1 flex-col items-center justify-center gap-6 py-16 text-center"
    >
      <p className="text-muted-foreground">{text}</p>
      {link && (
        <ButtonLink href={link.href} variant="outline">
          {link.label}
        </ButtonLink>
      )}
    </div>
  );
}
