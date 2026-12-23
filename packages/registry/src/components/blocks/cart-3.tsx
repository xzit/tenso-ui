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
export type Cart3Props = CartProps;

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

export function Cart3({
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
}: Cart3Props) {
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
            <div className="flex flex-col gap-6 in-data-[slot=dialog-content]:-mx-1 in-data-[slot=dialog-content]:px-1 in-data-[slot=dialog-content]:min-h-0 in-data-[slot=dialog-content]:flex-1 in-data-[slot=dialog-content]:overflow-y-auto">
              <ItemGroup data-slot="cart-items" className="grid gap-4 divide-y-0 @3xl:grid-cols-2">
                {items.map((item) => (
                  <Item key={item.id} as="li" variant="outline" data-slot="cart-item">
                    <ItemMedia size="lg" className="@md:size-28">
                      <Media source={item.image} />
                    </ItemMedia>
                    <ItemContent className="gap-3 self-stretch">
                      <div className="flex flex-1 justify-between gap-2">
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <CartItemText item={item} />
                        </div>
                        <div className="-mt-2.5">
                          <CartRemove item={item} action={action} />
                        </div>
                      </div>
                      <ItemActions className="justify-between">
                        <CartQuantity item={item} action={action} />
                        <span className="font-medium">{item.total}</span>
                      </ItemActions>
                    </ItemContent>
                  </Item>
                ))}
              </ItemGroup>
              <div className="grid gap-4 @3xl:grid-cols-2">
                <div className="flex flex-col gap-4 empty:hidden">
                  {discount && <CartDiscount discount={discount} action={action} />}
                  {children}
                </div>
                <Summary rows={summary} className="@3xl:col-start-2 @3xl:ps-4" />
              </div>
            </div>
            <div
              data-slot="cart-checkout"
              className="sticky bottom-0 grid shrink-0 grid-cols-2 items-center gap-x-4 gap-y-2 border-t border-border bg-background py-4 in-data-[slot=dialog-content]:pb-0"
            >
              <p className="flex flex-col">
                <span className="text-sm text-muted-foreground">{totalLabel}</span>
                <span className="text-xl font-medium">{total}</span>
              </p>
              <div className="ms-auto w-full max-w-xs">
                <CartCheckout label={checkoutLabel} action={checkoutAction} href={checkoutHref} id={checkoutId} />
              </div>
              {note && <p className="col-span-2 text-xs text-muted-foreground">{note}</p>}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
