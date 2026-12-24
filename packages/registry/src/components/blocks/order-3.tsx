import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Media, type MediaSource } from "@/components/ui/media";
import { Summary, type SummaryRow } from "@/components/ui/summary";
import { cn } from "@/lib/utils";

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

export interface OrderStep {
  /** Name of the step, such as `"Shipped"`. */
  label: string;
  /** Short text under it, such as the date. */
  note?: string;
}

export interface Order3Props {
  /** Steps from the payment to the door, each described below. Shows sample steps when left out. */
  steps?: OrderStep[];
  /**
   * Step the order is at, counting from 1. The ones before it show as done, and so does the last one when it gets there.
   * @defaultValue 3
   */
  currentStep?: number;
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
  /** Button next to the heading, such as the tracking page of the carrier. Link with a `label` and an `href`. `null` hides it. */
  cta?: { label: string; href: string } | null;
  /** Classes added to the section. */
  className?: string;
}

const checkIcon = (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="size-3.5"
  >
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

/** One under the other on a phone, side by side on wider screens. */
function OrderSteps({ steps, current }: { steps: OrderStep[]; current: number }) {
  return (
    <ol data-slot="order-steps" className="flex flex-col sm:flex-row">
      {steps.map((step, index) => {
        const number = index + 1;
        const isLast = number === steps.length;
        const isDone = number < current || (isLast && current >= number);
        const isCurrent = number === current && !isDone;
        return (
          <li
            key={step.label}
            data-state={isDone ? "done" : isCurrent ? "current" : "next"}
            aria-current={number === current ? "step" : undefined}
            className="flex gap-4 sm:flex-1 sm:flex-col sm:gap-3 sm:last:flex-none"
          >
            <div className="flex flex-col items-center sm:flex-row">
              <span
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-border text-muted-foreground",
                  isDone && "border-primary bg-primary text-primary-foreground",
                  isCurrent && "border-primary",
                )}
              >
                {isDone ? checkIcon : isCurrent && <span className="size-2 rounded-full bg-primary" />}
              </span>
              {!isLast && (
                <span
                  className={cn("min-h-8 w-0.5 flex-1 bg-border sm:h-0.5 sm:min-h-0 sm:w-auto", isDone && "bg-primary")}
                />
              )}
            </div>
            <div className="flex flex-col pb-6 text-sm sm:pe-4 sm:pb-0">
              <span className={cn("font-medium", isDone || isCurrent ? "text-foreground" : "text-muted-foreground")}>
                {step.label}
                {isDone && <span className="sr-only"> (done)</span>}
              </span>
              {step.note && <span className="text-muted-foreground">{step.note}</span>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function Order3({
  title = "Your order is on its way",
  description = "It should arrive in 3 to 5 days.",
  reference = "Order #1024",
  steps = [
    { label: "Paid", note: "Monday" },
    { label: "Prepared", note: "Tuesday" },
    { label: "Shipped", note: "Today" },
    { label: "Delivered" },
  ],
  currentStep = 3,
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
  cta = { label: "Track package", href: "#" },
  className,
}: Order3Props) {
  return (
    <section data-slot="order" className={cn("w-full bg-background py-12 md:py-20", className)}>
      <Container size="md" className="flex flex-col gap-10">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <div className="flex flex-col gap-3">
            {reference && <p className="text-sm text-muted-foreground">{reference}</p>}
            <Heading as="h1" className="text-balance">
              {title}
            </Heading>
            {description && <p className="max-w-lg text-muted-foreground">{description}</p>}
          </div>
          {cta && (
            <ButtonLink href={cta.href} variant="outline" className="shrink-0">
              {cta.label}
            </ButtonLink>
          )}
        </div>

        {steps.length > 0 && <OrderSteps steps={steps} current={currentStep} />}

        {items.length > 0 && (
          <div className="border-y border-border">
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
      </Container>
    </section>
  );
}
