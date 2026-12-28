# AGENTS.md: packages/astro

Native Astro version of every registry item. `packages/registry/scripts/astro.ts` adds these files to the items of the registry with `ui: "astro"`; an item without an Astro version fails the build. Experimental. The CLI installs them when `ui` is `astro` in wireframe.json.

## Commands

```bash
pnpm --filter @tenso-ui/astro typecheck   # astro check, and tsc for the tests
pnpm --filter @tenso-ui/astro test        # builds test/site and compares its HTML with React's
```

It has a TypeScript of its own (6), because `astro check` doesn't run on 7 yet. Astro needs Node 22.23 or later.

## Rules

- **Same HTML as React.** `test/parity.test.tsx` compares every block with its React version, and the primitives through one page written twice (`test/site/pages/primitives.astro` and `test/primitives.tsx`). Change both versions of a component in the same pull request.
- **Same names.** Files, `data-slot`, prop names and `example` content are the ones of the React version. `className` is `class`, and `defaultValue` and `defaultChecked` are the native `value` and `checked`.
- **One component per file.** An item with one part is `<name>.astro`. One with several is a folder with an `index.ts`, so `import { Dialog, DialogTrigger } from "@/components/ui/dialog"` reads the same as in React. Files of a folder import each other with `./`; anything else goes through `@/`.
- **Elements in props are slots** with the name of the prop (`logo`, `media`, `menuIcon`), and `children` is the default slot. Inside a list of data they are components: `{ icon: Rocket, title: "…" }`. Rich text there is a string or a component. Images are `MediaSource`.
- **No context.** Parts take what they share as props: `name` in `ToggleGroupItem` and the tabs, `product` in the parts of `product-form`. `Field` passes its props to the control through a function.
- **Ids are written by hand**, with the name of the block first (`contact-1-email`): Astro has no `useId`, and a random one would change the HTML on every build.
- **Scripts listen on `document`** and find their parts by `data-slot`. They run once, work for any number of components and keep working after `<ClientRouter />` changes the page. No framework, no custom elements.
- **Attributes given twice:** the browser keeps the first one, unlike a React spread, so read an attribute from `Astro.props` when others may set it (`data-slot` in `item-group.astro`).
- **Docs.** The guide is `apps/web/content/docs/(guide)/astro.mdx`; what only one component does differently goes in the `### In Astro` section of its page. Examples titled `src/pages/index.astro` are checked and built with the test site. The props tables read the slots from the source here.
- **Dependencies:** an Astro file can only import items its React version uses too, since both share `registryDependencies`.
