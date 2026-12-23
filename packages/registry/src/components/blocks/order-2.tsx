import * as React from "react";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { IconBox } from "@/components/ui/icon-box";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Media, type MediaSource } from "@/components/ui/media";
import { Summary, type SummaryRow } from "@/components/ui/summary";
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
  /** Image of the product: `{ src, alt }`, or an element of your own. Shows a placeholder when left out. */
  image?: MediaSource;
}

export interface OrderDetail {
  /** Heading of the detail, such as `"Shipping address"`. */
  title: string;
  /** Lines of text under it. */
  lines: string[];
}

export interface Order2Props {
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
  summary?: SummaryRow[];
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

export function Order2({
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
}: Order2Props) {
  return (
    <section data-slot="order" data-status={status} className={cn("w-full bg-background py-12 md:py-20", className)}>
      <Container className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-16">
        <div className="flex flex-col gap-10">
          <div className="flex flex-col items-start gap-4">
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
          {details.length > 0 && (
            <div data-slot="order-details" className="grid gap-8 border-t border-border pt-8 text-sm sm:grid-cols-2">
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
            <ButtonLink href={cta.href} variant="outline" className="self-start">
              {cta.label}
            </ButtonLink>
          )}
        </div>

        {items.length > 0 && (
          <Card className="gap-0 py-2 lg:sticky lg:top-24">
            <ItemGroup data-slot="order-items">
              {items.map((item, index) => (
                <Item key={`${item.name}-${index}`} as="li" className="items-center">
                  <ItemMedia>
                    <Media source={item.image} />
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle>{item.name}</ItemTitle>
                    {item.variant && <ItemDescription>{item.variant}</ItemDescription>}
                    {item.details?.map((detail) => (
                      <ItemDescription key={detail}>{detail}</ItemDescription>
                    ))}
                    <ItemDescription>Quantity: {item.quantity}</ItemDescription>
                  </ItemContent>
                  <span className="font-medium">{item.total}</span>
                </Item>
              ))}
            </ItemGroup>
            <Summary rows={summary} total={total} totalLabel={totalLabel} className="border-t border-border py-4" />
          </Card>
        )}
      </Container>
    </section>
  );
}
