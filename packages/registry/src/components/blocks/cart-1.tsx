import * as React from "react";
import { AutoForm } from "@/components/ui/auto-form";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NumberField } from "@/components/ui/number-field";
import { Placeholder } from "@/components/ui/placeholder";
import { cn } from "@/lib/utils";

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
  /** Most the reader can pick, such as what is left in stock. */
  maxQuantity?: number;
  /** Short notice under the line, such as `"Only 3 left"`. */
  note?: string;
  /** Image of the product. Shows a placeholder when left out. */
  image?: React.ReactNode;
}

export interface CartSummaryRow {
  /** What the amount is, such as `"Shipping"`. */
  label: string;
  /** The amount as text, such as `"$8.00"` or `"Free"`. */
  value: string;
}

export interface CartDiscount {
  /** Label of the field. */
  label: string;
  /** Text of the button that sends the code. */
  applyLabel: string;
  /** Codes already applied, each with a button that removes it. */
  codes?: string[];
  /** Message under the field when the last code didn't work. */
  error?: string;
}

export interface CartEmpty {
  /** Text shown in place of the items. */
  text: string;
  /** Link to keep shopping, with a `label` and an `href`. */
  link?: { label: string; href: string };
}

export interface Cart1Props {
  /** Heading of the cart. Shows sample text when left out. */
  title?: string;
  /** Lines of the cart, each described below. An empty list shows `empty`. Shows sample items when left out. */
  items?: CartItem[];
  /** Amounts over the total, each described below. Shows sample rows when left out. */
  summary?: CartSummaryRow[];
  /** Total as text, already formatted. Shows a sample total when left out. */
  total?: string;
  /**
   * Label of the total.
   * @defaultValue "Total"
   */
  totalLabel?: string;
  /**
   * Where changes go: a URL, which gets a POST request, or a server action. A new quantity sends `item` and `quantity`,
   * by itself. The other buttons add an `intent`: `remove` with `item`, `add-discount` or `remove-discount` with `code`.
   */
  action?: React.ComponentProps<"form">["action"];
  /** Discount code field, described below. `null` hides it. Shows a sample field when left out. */
  discount?: CartDiscount | null;
  /**
   * Text of the checkout button.
   * @defaultValue "Checkout"
   */
  checkoutLabel?: string;
  /** Where the checkout button goes: a URL, which gets a POST request, or a server action. */
  checkoutAction?: React.ComponentProps<"form">["action"];
  /** URL of the checkout, when it's a plain link. Used in place of `checkoutAction`. */
  checkoutHref?: string;
  /** Short line under the checkout button. Shows sample text when left out. */
  note?: string;
  /** Your own controls over the total, such as a note for the order. */
  children?: React.ReactNode;
  /** What shows when there are no items, described below. Shows sample text when left out. */
  empty?: CartEmpty;
  /** Classes added to the section. */
  className?: string;
}

const sampleItems: CartItem[] = [
  { id: "1", name: "Product name", href: "#", variant: "Black / M", price: "$48.00", total: "$48.00", quantity: 1 },
  {
    id: "2",
    name: "Another product",
    href: "#",
    variant: "Sand",
    price: "$36.00",
    compareAtPrice: "$48.00",
    total: "$72.00",
    quantity: 2,
    maxQuantity: 3,
    note: "Only 3 left",
  },
];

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

/** Sends itself when the number changes. The remove button has a form of its own, so Enter in the field never removes the line. */
function Quantity({ item, action }: { item: CartItem; action: Cart1Props["action"] }) {
  // Without an action there is nowhere to send a change, so the sample cart stays still.
  const Form = action ? AutoForm : "form";
  return (
    <Form action={action} method={methodFor(action)}>
      <input type="hidden" name="item" value={item.id} />
      <NumberField
        name="quantity"
        min={1}
        max={item.maxQuantity}
        defaultValue={item.quantity}
        required
        aria-label={`Quantity of ${item.name}`}
      />
    </Form>
  );
}

function RemoveButton({ item, action }: { item: CartItem; action: Cart1Props["action"] }) {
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

function Discount({ discount, action }: { discount: CartDiscount; action: Cart1Props["action"] }) {
  const id = React.useId();
  return (
    <div className="flex flex-col gap-3">
      <form action={action} method={methodFor(action)} className="flex flex-col gap-2">
        <input type="hidden" name="intent" value="add-discount" />
        <Label htmlFor={id}>{discount.label}</Label>
        <div className="flex gap-2">
          <Input
            id={id}
            name="code"
            required
            autoComplete="off"
            aria-invalid={discount.error ? true : undefined}
            aria-describedby={discount.error ? `${id}-error` : undefined}
          />
          <Button type="submit" variant="outline">
            {discount.applyLabel}
          </Button>
        </div>
        {discount.error && (
          <p id={`${id}-error`} className="text-sm text-destructive-muted-foreground">
            {discount.error}
          </p>
        )}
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

function Summary({ summary, total, totalLabel }: { summary: CartSummaryRow[]; total: string; totalLabel: string }) {
  return (
    <dl data-slot="cart-summary" className="flex flex-col gap-2 text-sm">
      {summary.map((row) => (
        <div key={row.label} className="flex justify-between gap-4">
          <dt className="text-muted-foreground">{row.label}</dt>
          <dd className="text-foreground">{row.value}</dd>
        </div>
      ))}
      <div className="flex justify-between gap-4 border-t border-border pt-4 text-base font-medium text-foreground first:border-0 first:pt-0">
        <dt>{totalLabel}</dt>
        <dd>{total}</dd>
      </div>
    </dl>
  );
}

function Checkout({ label, action, href }: { label: string; action: Cart1Props["checkoutAction"]; href?: string }) {
  if (href) {
    return (
      <ButtonLink href={href} size="lg" className="w-full">
        {label}
      </ButtonLink>
    );
  }
  return (
    <form action={action} method={methodFor(action)}>
      <Button type="submit" size="lg" className="w-full">
        {label}
      </Button>
    </form>
  );
}

export function Cart1({
  title = "Your cart",
  items = sampleItems,
  summary = [
    { label: "Subtotal", value: "$120.00" },
    { label: "Shipping", value: "$8.00" },
  ],
  total = "$128.00",
  totalLabel = "Total",
  action,
  discount = { label: "Discount code", applyLabel: "Apply" },
  checkoutLabel = "Checkout",
  checkoutAction,
  checkoutHref,
  note = "Taxes are calculated at checkout.",
  children,
  empty = { text: "Your cart is empty.", link: { label: "Continue shopping", href: "/" } },
  className,
}: Cart1Props) {
  return (
    <section data-slot="cart" className={cn("w-full bg-background py-12 md:py-16", className)}>
      <Container>
        <Heading as="h1">{title}</Heading>
        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-6 py-16 text-center">
            <p className="text-muted-foreground">{empty.text}</p>
            {empty.link && (
              <ButtonLink href={empty.link.href} variant="outline">
                {empty.link.label}
              </ButtonLink>
            )}
          </div>
        ) : (
          <div className="mt-8 grid items-start gap-10 lg:grid-cols-[1fr_22rem] lg:gap-16">
            <ul data-slot="cart-items" className="divide-y divide-border border-y border-border">
              {items.map((item) => (
                <li key={item.id} data-slot="cart-item" className="flex gap-4 py-6 sm:gap-6">
                  <div className="size-24 shrink-0 overflow-hidden rounded-md *:size-full *:object-cover sm:size-28">
                    {item.image ?? <Placeholder className="aspect-square" />}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
                    <div className="flex justify-between gap-4 text-sm">
                      <div className="flex min-w-0 flex-col gap-1">
                        {item.href ? (
                          <a href={item.href} className="font-medium text-foreground hover:underline">
                            {item.name}
                          </a>
                        ) : (
                          <span className="font-medium text-foreground">{item.name}</span>
                        )}
                        {item.variant && <span className="text-muted-foreground">{item.variant}</span>}
                        {item.details?.map((detail) => (
                          <span key={detail} className="break-words text-muted-foreground">
                            {detail}
                          </span>
                        ))}
                        <span className="flex flex-wrap gap-2 text-muted-foreground">
                          {item.price}
                          {item.compareAtPrice && <s>{item.compareAtPrice}</s>}
                        </span>
                        {item.note && <span className="text-primary-muted-foreground">{item.note}</span>}
                      </div>
                      <span className="font-medium text-foreground">{item.total}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <Quantity item={item} action={action} />
                      <RemoveButton item={item} action={action} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <Card className="gap-6 lg:sticky lg:top-24">
              {discount && <Discount discount={discount} action={action} />}
              {children}
              <Summary summary={summary} total={total} totalLabel={totalLabel} />
              <div className="flex flex-col gap-3">
                <Checkout label={checkoutLabel} action={checkoutAction} href={checkoutHref} />
                {note && <p className="text-center text-sm text-muted-foreground">{note}</p>}
              </div>
            </Card>
          </div>
        )}
      </Container>
    </section>
  );
}
