import {
  CartCheckout,
  CartDiscount,
  CartEmpty,
  type CartItem,
  CartItemText,
  CartPrice,
  type CartProps,
  CartQuantity,
  CartRemove,
} from "@/components/ui/cart-form";
import { Heading } from "@/components/ui/heading";
import { Item, ItemContent, ItemGroup, ItemMedia } from "@/components/ui/item";
import { Media } from "@/components/ui/media";
import { Summary } from "@/components/ui/summary";
import { cn } from "@/lib/utils";

/** The same in every cart block, so one can take the place of another. */
export type Cart2Props = CartProps;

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

const columns = "@3xl:grid-cols-[minmax(0,1fr)_7rem_9rem_6rem_2.5rem]";

export function Cart2({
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
}: Cart2Props) {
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
          <>
            <div className="in-data-[slot=dialog-content]:min-h-0 in-data-[slot=dialog-content]:flex-1 in-data-[slot=dialog-content]:overflow-y-auto">
              <div
                aria-hidden="true"
                className={cn(
                  "hidden gap-4 border-b border-border pb-3 text-sm text-muted-foreground @3xl:grid",
                  columns,
                )}
              >
                <span>Product</span>
                <span>Price</span>
                <span>Quantity</span>
                <span className="text-end">Total</span>
              </div>
              <ItemGroup data-slot="cart-items" className="-mx-1 px-1">
                {items.map((item) => (
                  <Item
                    key={item.id}
                    as="li"
                    data-slot="cart-item"
                    className={cn(
                      "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-3 first:pt-0 @3xl:first:pt-3",
                      columns,
                    )}
                  >
                    <div className="flex min-w-0 items-start gap-3 @3xl:items-center">
                      <ItemMedia size="sm">
                        <Media source={item.image} />
                      </ItemMedia>
                      <ItemContent>
                        <CartItemText item={item} priceClassName="@3xl:hidden" />
                      </ItemContent>
                    </div>
                    <CartPrice item={item} className="hidden @3xl:flex" />
                    <span className="self-start text-end font-medium @3xl:order-1 @3xl:self-auto">{item.total}</span>
                    <div className="ps-15 @3xl:ps-0">
                      <CartQuantity item={item} action={action} />
                    </div>
                    <div className="flex justify-end @3xl:order-2">
                      <CartRemove item={item} action={action} />
                    </div>
                  </Item>
                ))}
              </ItemGroup>
            </div>
            <div
              data-slot="cart-checkout"
              className="grid shrink-0 gap-4 border-t border-border pt-4 @3xl:grid-cols-2 @3xl:gap-16 @3xl:pt-6"
            >
              <div className="flex flex-col gap-4 empty:hidden @3xl:max-w-sm">
                {discount && <CartDiscount discount={discount} action={action} />}
                {children}
              </div>
              <div className="flex w-full flex-col gap-4 @3xl:col-start-2 @3xl:ms-auto @3xl:max-w-sm">
                <Summary rows={summary} total={total} totalLabel={totalLabel} />
                <CartCheckout label={checkoutLabel} action={checkoutAction} href={checkoutHref} id={checkoutId} />
                {note && <p className="text-center text-xs text-muted-foreground">{note}</p>}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
