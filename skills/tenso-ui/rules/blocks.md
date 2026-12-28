# Blocks

How to choose, place and fill blocks. Block names are `<category>-<n>` and their exports are `<Category><N>` (`pricing-2` → `Pricing2`).

## Search before writing a section

Look in the registry first. Write a section by hand only when no block fits, and then follow [styling.md](styling.md).

**Incorrect:** writing a pricing section from scratch with `div`s and Tailwind colors.

**Correct:**

```bash
npx tenso-ui list --type block --json   # or search_items { "query": "pricing" }
npx tenso-ui view pricing-1 pricing-2 --json
npx tenso-ui add pricing-1 --yes
```

## Content goes in props

Every block prop is optional and shows sample content when left out. Put the user's text, links and lists in the page file. Don't edit the block's source to change copy.

**Incorrect:** changing the default `title` inside `components/blocks/hero-1.tsx`.

**Correct:**

```tsx
import { Hero1 } from "@/components/blocks/hero-1";

export default function Page() {
  return (
    <Hero1
      eyebrow="Physiotherapy in Mérida"
      title="Move without pain again"
      description="Sessions for sports injuries, back pain and recovery after surgery."
      primaryCta={{ label: "Book a session", href: "/book" }}
      secondaryCta={{ label: "Our services", href: "#services" }}
    />
  );
}
```

Props that hold elements (`media`, logos, icons) take your own JSX to replace the placeholder. The `image` of a product, a cart line or an order line also takes `{ src, alt }`; use that in `.astro` pages, where JSX in props fails. With `ui: "astro"`, see [astro.md](astro.md).

## One navbar and one footer, in the layout

A site has one navbar and one footer, rendered by the shared layout. Pages never include them.

**Incorrect:** `<Navbar1 />` and `<Footer1 />` at the top and bottom of every page.

**Correct:** with a layout code from the builder, `add_layout` (`npx tenso-ui add layout <code>`) writes the shared layout once. If the site already has its own layout with a header and footer, put the blocks there:

```tsx
<body>
  <Navbar1 />
  {children}
  <Footer1 />
</body>
```

A navbar only sticks as a direct child of the page or layout. Give a wrapper `className="contents"` if it needs one.

## Your own controls go inside the navbar

A theme toggle or a button that opens the cart goes between the navbar's tags and shows at its end. Don't edit the navbar to add it.

**Correct:** leave the cart out of `actions` when a side sheet replaces its link.

```tsx
<Navbar3 actions={[{ label: "Search", href: "/search", icon: <SearchIcon /> }]}>
  <ThemeToggle />
  <CartSheet />
</Navbar3>
```

https://ui.tenso.co/docs/blocks/navbar-3 has the code of a cart in a side sheet, with `cart-1` inside a `Dialog`. The three carts fit both a page and a side sheet.

## Stores: the block shows, the project decides

`product-detail`, `cart` and `order` take text that is already formatted. Stock and prices per combination go in `variants`; leave `available` out when the store doesn't track stock. Subscriptions go in `plans`, and fields such as an engraving inside `product-detail`, over its button. Show both in the cart with `details`. Changes arrive as form fields in `action`, so check prices and quantities again on the server.

**Incorrect:** adding state to a cart block to compute its total.

**Correct:**

```tsx
<Cart1 items={items} summary={summary} total={total} action={updateCart} checkoutAction={startCheckout} />
```

## Icons come from the project

tenso/ui installs no icon library. Blocks draw sample SVG placeholders and take icons through `ReactNode` props (`icon`, `menuIcon`, `closeIcon`, `featureIcon`, `checkIcon`…). Pass icons from the library the project already uses, or the one the user asks for.

**Incorrect:** installing an icon library the project doesn't use, or editing the block to swap its SVG.

**Correct:**

```tsx
import { Activity, HeartPulse } from "lucide-react"; // the project's own icon library

<Features1
  features={[
    { icon: <HeartPulse aria-hidden />, title: "Sports injuries", description: "…" },
    { icon: <Activity aria-hidden />, title: "Back pain", description: "…" },
  ]}
/>;
```

An item icon left out shows nothing. A block-wide icon with a default (`featureIcon`, `checkIcon`) takes `null` to show none:

```tsx
<Pricing1 featureIcon={null} />
```

## className for placement, not for restyling

`className` merges last, so it wins. Use it for spacing, position and section colors, not to recolor or retype the block's parts.

**Incorrect:** `<Hero1 className="bg-blue-600 text-white font-serif" />`

**Correct:**

```tsx
<Hero1 className="py-32" />
<Features1 className="bg-surface" />
<Stats1 className="dark" />
<Navbar1 className="static" />
```

`dark` and `light` as plain classes flip a whole band; see [styling.md](styling.md).

## Changing installed items

Edit a block's source only for changes that props and `className` can't make. `npx tenso-ui diff <name>` then shows how it drifted from the registry.

**Incorrect:** `npx tenso-ui add hero-1 --overwrite` to "refresh" a block without asking.

**Correct:** run `npx tenso-ui diff hero-1`, show the user what would change, and pass `--overwrite` (or `overwrite: true`) only with their say-so. It replaces their copy of that item.
