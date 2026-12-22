import * as React from "react";
import { cn } from "@/lib/utils";

export interface SummaryRow {
  /** What the amount is, such as `"Shipping"`. */
  label: string;
  /** The amount as text, such as `"$8.00"` or `"Free"`. */
  value: string;
}

export interface SummaryOwnProps {
  /** Amounts over the total, each described below. */
  rows?: SummaryRow[];
  /** Total as text, already formatted. Leave it out to show it elsewhere. */
  total?: string;
  /**
   * Label of the total.
   * @defaultValue "Total"
   */
  totalLabel?: string;
}

/** Amounts of a cart, an order or an invoice, with the total under a line. It doesn't add anything up. */
export function Summary({
  rows = [],
  total,
  totalLabel = "Total",
  className,
  ...props
}: Omit<React.ComponentProps<"dl">, "children"> & SummaryOwnProps) {
  return (
    <dl data-slot="summary" className={cn("flex flex-col gap-2 text-sm", className)} {...props}>
      {rows.map((row) => (
        <div key={row.label} data-slot="summary-row" className="flex justify-between gap-4">
          <dt className="text-muted-foreground">{row.label}</dt>
          <dd className="text-foreground">{row.value}</dd>
        </div>
      ))}
      {total && (
        <div
          data-slot="summary-total"
          className="flex justify-between gap-4 border-t border-border pt-4 text-base font-medium text-foreground first:border-0 first:pt-0"
        >
          <dt>{totalLabel}</dt>
          <dd>{total}</dd>
        </div>
      )}
    </dl>
  );
}
