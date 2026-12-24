import {
  CartCheckout,
  CartDiscount,
  CartEmpty,
  type CartItem,
  CartItemText,
  type CartProps,
  CartQuantity,
  CartRemove,
} from "@/components/ui/cart-form";
import { Heading } from "@/components/ui/heading";
import { Item, ItemActions, ItemContent, ItemGroup, ItemMedia } from "@/components/ui/item";
import { Media } from "@/components/ui/media";
import { Summary } from "@/components/ui/summary";
import { cn } from "@/lib/utils";

/** The same in every cart block, so one can take the place of another. */
export type Cart1Props = CartProps;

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
  checkoutId,
  note = "Taxes are calculated at checkout.",
  children,
  empty = { text: "Your cart is empty.", link: { label: "Continue shopping", href: "/" } },
  className,
}: Cart1Props) {
  return (
    // The layout follows the width of the cart and not of the screen, so it fits a page and a dialog. In a dialog it has
    // no padding of its own, and the items scroll while the total stays in view.
    <section
      data-slot="cart"
      className={cn(
        "w-full bg-background py-12 text-foreground md:py-16",
        "in-data-[slot=dialog-content]:flex in-data-[slot=dialog-content]:min-h-0 in-data-[slot=dialog-content]:flex-1 in-data-[slot=dialog-content]:flex-col in-data-[slot=dialog-content]:p-0!",
        className,
      )}
    >
      <div className="@container mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 in-data-[slot=dialog-content]:min-h-0 in-data-[slot=dialog-content]:flex-1 in-data-[slot=dialog-content]:px-0! sm:px-6 lg:px-8">
        {title && <Heading as="h1">{title}</Heading>}
        {items.length === 0 ? (
          <CartEmpty {...empty} />
        ) : (
          <div className="flex flex-col gap-6 in-data-[slot=dialog-content]:min-h-0 in-data-[slot=dialog-content]:flex-1 @3xl:grid @3xl:grid-cols-[minmax(0,1fr)_20rem] @3xl:items-start @3xl:gap-12 @5xl:grid-cols-[minmax(0,1fr)_22rem] @5xl:gap-16">
            {/* The negative margin keeps focus rings from being cut off when the list scrolls. */}
            <ItemGroup
              data-slot="cart-items"
              className="-mx-1 px-1 in-data-[slot=dialog-content]:min-h-0 in-data-[slot=dialog-content]:flex-1 in-data-[slot=dialog-content]:overflow-y-auto @3xl:mx-0 @3xl:border-y @3xl:border-border @3xl:px-0"
            >
              {items.map((item) => (
                <Item
                  key={item.id}
                  as="li"
                  data-slot="cart-item"
                  className="first:pt-0 @3xl:gap-6 @3xl:py-6 @3xl:first:pt-6"
                >
                  <ItemMedia size="lg" className="@3xl:size-28">
                    <Media source={item.image} />
                  </ItemMedia>
                  <ItemContent className="gap-3 @3xl:min-h-28 @3xl:justify-between">
                    <div className="flex justify-between gap-4">
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <CartItemText item={item} />
                      </div>
                      <span className="font-medium">{item.total}</span>
                    </div>
                    <ItemActions className="justify-between">
                      <CartQuantity item={item} action={action} />
                      <CartRemove item={item} action={action} />
                    </ItemActions>
                  </ItemContent>
                </Item>
              ))}
            </ItemGroup>
            <div
              data-slot="cart-checkout"
              className="flex shrink-0 flex-col gap-4 border-t border-border pt-4 @3xl:sticky @3xl:top-24 @3xl:gap-6 @3xl:rounded-lg @3xl:border @3xl:bg-surface @3xl:p-6 @3xl:shadow-(--surface-shadow)"
            >
              {discount && <CartDiscount discount={discount} action={action} />}
              {children}
              <Summary rows={summary} total={total} totalLabel={totalLabel} />
              <CartCheckout label={checkoutLabel} action={checkoutAction} href={checkoutHref} id={checkoutId} />
              {note && <p className="text-center text-xs text-muted-foreground">{note}</p>}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
