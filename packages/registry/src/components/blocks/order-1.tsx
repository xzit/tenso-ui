import * as React from "react";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { IconBox } from "@/components/ui/icon-box";
import { Placeholder } from "@/components/ui/placeholder";
import { cn } from "@/lib/utils";

export type OrderStatus = "paid" | "pending" | "failed";

export interface OrderItem {
  /** Name of the product. */
  name: string;
  /** Picked choices, such as `"Black / M"`. */
  variant?: string;
  /** Lines of text under the choices, such as `"Every month"` or `"Engraving: Ana"`. */
  details?: string[];
  /** How many were bought. */
  quantity: number;
  /** Price of the whole line, already formatted. */
  total: string;
  /** Image of the product. Shows a placeholder when left out. */
  image?: React.ReactNode;
}

export interface OrderSummaryRow {
  /** What the amount is, such as `"Shipping"`. */
  label: string;
  /** The amount as text, such as `"$8.00"` or `"Free"`. */
  value: string;
}

export interface OrderDetail {
  /** Heading of the detail, such as `"Shipping address"`. */
  title: string;
  /** Lines of text under it. */
  lines: string[];
}

export interface Order1Props {
  /**
   * How the payment went, which sets the icon and its color. `pending` is for payments that take a while, such as a
   * bank transfer or cash. Change `title` and `description` along with it.
   * @defaultValue "paid"
   */
  status?: OrderStatus;
  /** Icon over the heading, in place of the one for the status. `null` hides it. */
  icon?: React.ReactNode;
  /** Heading of the page. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Order number or date, as text. Shows a sample number when left out. */
  reference?: string;
  /** What was bought, each described below. An empty list hides it. Shows sample items when left out. */
  items?: OrderItem[];
  /** Amounts over the total, each described below. Shows sample rows when left out. */
  summary?: OrderSummaryRow[];
  /** Total as text, already formatted. Shows a sample total when left out. */
  total?: string;
  /**
   * Label of the total.
   * @defaultValue "Total"
   */
  totalLabel?: string;
  /** Short facts under the order, such as the address or the payment method, each described below. Shows sample details when left out. */
  details?: OrderDetail[];
  /** Button at the end. Link with a `label` and an `href`. `null` hides it. */
  cta?: { label: string; href: string } | null;
  /** Classes added to the section. */
  className?: string;
}

const iconPaths: Record<OrderStatus, string> = {
  paid: "M20 6 9 17l-5-5",
  pending: "M12 6v6l4 2",
  failed: "M18 6 6 18M6 6l12 12",
};

const iconClasses: Record<OrderStatus, string | undefined> = {
  paid: undefined,
  pending: "bg-muted text-foreground",
  failed: "bg-destructive-muted text-destructive-muted-foreground",
};

export function Order1({
  status = "paid",
  icon,
  title = "Thank you for your order",
  description = "We sent a confirmation to your email. We'll let you know when it ships.",
  reference = "Order #1024",
  items = [
    { name: "Product name", variant: "Black / M", quantity: 1, total: "$48.00" },
    { name: "Another product", variant: "Sand", quantity: 2, total: "$72.00" },
  ],
  summary = [
    { label: "Subtotal", value: "$120.00" },
    { label: "Shipping", value: "$8.00" },
  ],
  total = "$128.00",
  totalLabel = "Total",
  details = [
    { title: "Shipping address", lines: ["Full name", "123 Street name", "City, State 00000"] },
    { title: "Shipping method", lines: ["Standard, 3 to 5 days"] },
  ],
  cta = { label: "Continue shopping", href: "/" },
  className,
}: Order1Props) {
  return (
    <section data-slot="order" data-status={status} className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container size="sm" className="flex flex-col gap-10">
        <div className="flex flex-col items-center gap-4 text-center">
          {icon !== null && (
            <IconBox size="lg" shape="circle" className={iconClasses[status]}>
              {icon ?? (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {status === "pending" && <circle cx="12" cy="12" r="9" />}
                  <path d={iconPaths[status]} />
                </svg>
              )}
            </IconBox>
          )}
          {reference && <p className="text-sm text-muted-foreground">{reference}</p>}
          <Heading as="h1" className="text-balance">
            {title}
          </Heading>
          {description && <p className="max-w-lg text-muted-foreground">{description}</p>}
        </div>

        {items.length > 0 && (
          <div className="border-y border-border">
            <ul data-slot="order-items" className="divide-y divide-border">
              {items.map((item, index) => (
                <li key={`${item.name}-${index}`} className="flex items-center gap-4 py-4 text-sm">
                  <div className="size-16 shrink-0 overflow-hidden rounded-md *:size-full *:object-cover">
                    {item.image ?? <Placeholder className="aspect-square [&_svg]:size-5" />}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="font-medium text-foreground">{item.name}</span>
                    {item.variant && <span className="text-muted-foreground">{item.variant}</span>}
                    {item.details?.map((detail) => (
                      <span key={detail} className="break-words text-muted-foreground">
                        {detail}
                      </span>
                    ))}
                    <span className="text-muted-foreground">Quantity: {item.quantity}</span>
                  </div>
                  <span className="font-medium text-foreground">{item.total}</span>
                </li>
              ))}
            </ul>
            <dl data-slot="order-summary" className="flex flex-col gap-2 border-t border-border py-4 text-sm">
              {summary.map((row) => (
                <div key={row.label} className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">{row.label}</dt>
                  <dd className="text-foreground">{row.value}</dd>
                </div>
              ))}
              <div className="flex justify-between gap-4 pt-2 text-base font-medium text-foreground">
                <dt>{totalLabel}</dt>
                <dd>{total}</dd>
              </div>
            </dl>
          </div>
        )}

        {details.length > 0 && (
          <div data-slot="order-details" className="grid gap-8 text-sm sm:grid-cols-2">
            {details.map((detail) => (
              <div key={detail.title} className="flex flex-col gap-1">
                <h2 className="font-medium text-foreground">{detail.title}</h2>
                {detail.lines.map((line, index) => (
                  <p key={index} className="text-muted-foreground">
                    {line}
                  </p>
                ))}
              </div>
            ))}
          </div>
        )}

        {cta && (
          <ButtonLink href={cta.href} variant="outline" className="self-center">
            {cta.label}
          </ButtonLink>
        )}
      </Container>
    </section>
  );
}
