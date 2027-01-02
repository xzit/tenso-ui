# AGENTS.md: packages/registry

Source of every component that `tenso add` copies into a user's project, and the build that turns it into static JSON (`dist/r/<name>.json`, `dist/r/index.json`, `dist/wireframe.schema.json`). The site copies `dist/` to `apps/web/public` and serves it at `https://ui.tenso.co/r/<name>.json`.

## Commands

```bash
pnpm build:registry                        # from the root (core must be built first: pnpm build does both)
pnpm --filter @tenso-ui/registry typecheck
```

The build fails, listing every problem, when a file uses a relative import, imports a package its item doesn't list in `dependencies`, or imports an `@/...` file that isn't in the registry.

## Layout

```
registry.json               manifest: one entry per item (name, type, title, description, category, files, dependencies)
src/lib/utils.ts            cn(), re-exported from the `cn` package ("utils" item)
src/lib/                    code with nothing to show (registry:lib), such as theme-script. Installed next to utils; other items can't import it
src/components/ui/          primitives (registry:ui): button, card, dialog, accordion…
src/components/blocks/      website blocks (registry:block): navbar-1, hero-1, pricing-1…
```

Source files import with the same aliases a user project has (`@/components/ui/button`, `@/lib/utils`) so they typecheck and render on the site. The build rewrites them to placeholders (`{{ui}}`, `{{blocks}}`, `{{utils}}`) that the CLI resolves from the user's `wireframe.json`, and it derives `registryDependencies` from those imports. Never write `registryDependencies` by hand, except for an item that only works along with another it doesn't import, as `theme-toggle` does with `theme-script`.

## Component contract

These rules make the components themeable and replaceable. When in doubt, copy what an existing primitive does: `ui/input.tsx` (fields), `ui/button.tsx` (states and focus rings), `ui/heading.tsx` (heading sizes), `ui/icon-box.tsx` (tinted icons). How the tokens behind them work is in the JSDoc of `packages/core/src/tokens.ts`.

- **No dependencies** besides React and `cn` (through `@/lib/utils`). No icon library: inline `<svg aria-hidden="true">` with `stroke="currentColor"`, replaceable through a `ReactNode` prop (`icon`, `menuIcon`, `featureIcon`…). Icons drawn from Lucide (ISC) or another set need it listed in `THIRD_PARTY_NOTICES.md`. An optional icon renders nothing when it's missing: no empty `<IconBox>`, wrapper or gap. A per-item `icon` with no value shows no icon (`{item.icon && <IconBox>{item.icon}</IconBox>}`), and a block-wide icon with a default (`featureIcon`, `checkIcon`…) takes `null` for none, which its JSDoc says.
- **Only token classes.** No raw colors (`bg-blue-500`, hex, `oklch()`), no fixed font families, no opacity for states (`hover:bg-primary/90`): use the state tokens (`hover:bg-primary-hover`, `active:bg-muted-hover`); the one exception is the inverted button of a primary band (`cta-3.tsx`), which has no role for its hover. Scale steps aren't Tailwind colors: classes always name a role. Errors use the `destructive` tokens.
- **Section colors.** Sections use `bg-background` (or `bg-surface` for a block designed as a muted band, like `header-1`), cards `border border-border bg-surface shadow-(--surface-shadow)`, fills `bg-muted`; never a fixed `shadow-*` or a `dark:` class. A block designed as a band in another color sets the roles its content reads on its section, to scale roles with `--theme()` (`[--background:--theme(--color-primary)]`…, see `cta-3.tsx`), never to a default role the same element changes, instead of recoloring each element, so primitives inside follow. Users change a block's colors with classes (`bg-surface`, `dark`, `light`, role overrides), so a block's root always merges `className` last.
- **Section edges:** only navbars and page headers draw a bottom border and footers a top border, so stacked blocks never draw a double line.
- **Labels and errors:** a control with a visible label goes in `<Field>`, which joins the label, the help and the error to it. A message about the whole form or page goes in `<Alert>`. A block with a form takes `errors`, so an action can say what is wrong.
- **Fields, controls and headings** use the theme's tokens, never fixed values: fields copy `ui/input.tsx` (field style, `--border-width-control`, invalid state), controls use `rounded-control`, headings use `<Heading>` (`size="display"` for page titles) and other heading-font text pairs `font-heading` with `font-(--heading-weight) tracking-(--heading-tracking)`. Selected states use `primary`, not `foreground`; tinted icon boxes use `<IconBox>` and list check marks `text-primary-muted-foreground`, so they follow the theme color. Every scale has the same roles (`primary-surface`, `destructive-ring`…): `primary-muted` is the soft theme color; the `secondary` button and badge are the soft gray (`bg-muted`). `destructive` is for errors and deleting only. Invalid fields set `aria-invalid:[--input:--theme(--color-destructive-input)]` and focus with `outline-destructive-ring`. Never add a custom `border-*` or `text-*` utility that `cn()` could read as a color.
- **`data-slot` on every part** (`data-slot="card-header"`), plus `data-variant`, `data-size` or `data-side` where relevant. This is the styling API and must stay stable. A primitive's parts are its name or `<name>-<part>`, a block's root is its category, and every part is listed in the `## Parts` section of its docs page (`apps/web/test/parts.test.ts` checks it).
- **Native behavior:** `<details>` for Accordion, `<dialog>` for Dialog and mobile menus. No client state libraries; `"use client"` only when a component needs hooks or event handlers.
- **Sample content is a wireframe, never a brand.** No company or network logos in defaults. Social links show a dashed circle (`SocialPlaceholder`: a 24×24 `<svg>` with one `<circle r="9">` and `strokeDasharray="3.5 3.5"` in `currentColor`, copied into each block that needs it, as in `footer-2.tsx` and `footer-3.tsx`) until the user passes `icon`; the link keeps the network's name as `aria-label` and `title`. Logo clouds (the Logos category) show `LogoMark`, a generic mark and the word "Logo" drawn as shapes so it doesn't follow the theme fonts (`logos-1.tsx`). Images and media use `<Placeholder>`; text uses neutral sample copy. When a block's props change, update its docs page's usage example (see `apps/web/AGENTS.md`).
- **Ports to other frameworks:** keep browser logic in plain functions that take DOM elements (`openDialog` in `ui/dialog.tsx`, `stepInput` in `ui/number-field.tsx`), so a native Astro or Vue version can reuse them and React only wires them up. Space for the user's own controls is `children`, which maps to a slot, never an element inside a list of data. An image in a list takes `MediaSource` (`ui/media.tsx`), so it can be plain data.
- **Props:** primitives extend the native element props and accept `className`, merged last with `cn()`; their own props live in an exported interface with JSDoc. Blocks take typed content props, **every prop optional with sample defaults**, each with a JSDoc comment (`@defaultValue` for short defaults): the docs build their props table from it.
- **Example content comes from the defaults.** The build (`scripts/examples.ts`) bundles each block, runs it in Node and writes every default that plain data can hold (text, numbers, links, lists of those) to the item's `example`; generated pages write it out as props. Defaults that hold elements (media, icons, logos, rich text) stay out, as do `null` and `false`. So put content in props with data defaults rather than hard-coding it in the markup, and keep element defaults (`icon`, `media`) in their own props, apart from the data. Prop names are the contract for every framework a block will ship for: a Vue or Svelte version takes the same names and the same `example`. `apps/web/test/examples.test.ts` checks that a block renders the same with its example as with no props, and that a page with every example compiles.
- **Accessibility:** semantic elements, headings in order, `aria-label` on icon-only buttons, `focus-visible:outline-2 focus-visible:outline-ring` (inset on anything with a border or fill, outside on solid buttons, checkboxes, links and images, as in Radix Themes). Fields don't change on hover; placeholders use `placeholder:text-placeholder`.
- **Responsive:** mobile first; blocks must look right at 375px and 1280px. A block that also goes inside a `Dialog`, such as the carts, follows its own width with `@container` and `@3xl:`, and drops its padding there with `in-data-[slot=dialog-content]:p-0!`. Its side padding goes inside the `max-w-6xl`, as in `Container`, so it lines up with the other blocks.

## Adding an item

Every item also has a native Astro version in `packages/astro`, which the build adds to its files. See [packages/astro/AGENTS.md](../astro/AGENTS.md).

1. Write the file under `src/components/ui/` or `src/components/blocks/`. Blocks are named `<category>-<n>.tsx` and export `<Category><N>` (`pricing-2.tsx` → `Pricing2`).
2. Add the entry to `registry.json`, and give a block the next free number in `ids.json` (primitives and lib items have no id). `category` for blocks must be one of the categories in `apps/web/src/lib/block-categories.ts` (add a new one there, plus a `apps/web/content/docs/blocks/(<category>)/` folder with its card page and `meta.json`, and the folder in `blocks/meta.json`, if needed). Primitives use one of `actions`, `forms`, `layout`, `display`, `overlays`, `ecommerce`, and add the page to `apps/web/content/docs/primitives/meta.json`: under Ecommerce when it only makes sense in a store (`cart-form`), under Components when it has other uses (`summary`).
3. `pnpm build:registry`, then follow the "Adding a component page" steps in `apps/web/AGENTS.md` (preview, doc page, screenshot).

## Ids

`ids.json` gives every block a permanent number, used by page preset codes. Only blocks have ids, since a code is a list of blocks; primitives are found by name through `registryDependencies`. It is append-only: a new block takes the next number (the build says which), an id never changes, and a retired block keeps its line so the CLI can still name it in old codes. Numbers are sequential, with no ranges per category. The build fails on duplicates, gaps, a block without an id or a non-block with one, and `packages/cli/test/page.test.ts` freezes the 0.1.0 numbers. The names `index`, `ids`, `pro` and `page` are reserved.

## Pro items

A Pro block is an entry in `registry.json` with `pro: true` and no `files`: its title, description, category and any known `registryDependencies` are public, its source lives in a private Pro registry and is served from the auth-gated `/r/pro/<name>.json` route on ui.tenso.co (not built yet). It takes the next number in `ids.json` like any block, so page presets can mix free and Pro blocks. The build puts it in `dist/r/index.json` with `pro: true` and writes no `dist/r/<name>.json`; the CLI reads the flag there and fetches the item from the Pro route with `TENSO_API_KEY`. Never add Pro source files to this public package. There are no Pro blocks yet.

The private Pro registry has its own `registry.json` (name, files, dependencies only) and builds with `pnpm --filter @tenso-ui/registry build:pro <folder> [--out <dir>]` (`scripts/build-pro.ts`), which takes title, description, category and id from this package so they never drift, and lets Pro files import the public primitives. `scripts/compile.ts` holds what both builds share. The Pro build doesn't read `example` props yet, so pages write Pro blocks bare.
