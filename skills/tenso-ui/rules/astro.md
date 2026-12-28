# Native Astro

For projects whose `ui` is `astro` in `wireframe.json` (`get_project_config` returns it). Components are `.astro` files with the same names, props and sample content as in React. The other rules still apply; this file covers what is written differently.

## Imports and classes

Blocks, and primitives with one part, are default imports from their `.astro` file. Primitives with several parts, and Button, keep named imports from their folder. `className` is `class`, also in `buttonClass()`.

**Incorrect:**

```astro
---
import { Hero1 } from "@/components/blocks/hero-1";
---

<Hero1 client:load className="py-32" />
```

**Correct:**

```astro
---
import Hero1 from "@/components/blocks/hero-1.astro";
import { Card, CardTitle } from "@/components/ui/card";
---

<Hero1 class="py-32" />
```

Never add a `client:` directive, and don't install React for these components.

## Logos, images and icons are slots

A prop that holds an element in React is a slot with the same name.

**Incorrect:** `<Navbar1 logo={<img src="/logo.svg" alt="Acme" />} />`

**Correct:**

```astro
<Navbar1>
  <img slot="logo" src="/logo.svg" alt="Acme" class="h-6" />
  <ThemeToggle />
</Navbar1>
```

## Inside a list, pass the component

**Incorrect:** `features={[{ icon: <Leaf />, title: "Organic", description: "…" }]}`

**Correct:** `features={[{ icon: Leaf, title: "Organic", description: "…" }]}`, with the icon imported from the project's own library. FAQ answers and long-form sections take a string or a component. Images in a list take `{ src, alt }`.

## Parts don't share state

- `Field` takes an `id` and a function: `<Field id="email" label="Email">{(control: object) => <Input {...control} name="email" />}</Field>`.
- `ToggleGroupItem` takes `name` and `checked`. `TabsTrigger` and `TabsContent` take `name`, `value` and `selected`.
- The parts of `product-form` take `product`, from `getProduct()`.
- To react to the user, write a `<script>`, not `onClick`.

## Limits

- `null` doesn't hide a default icon. An empty slot does: `<Fragment slot="featureIcon" />`.
- Don't use the same block with a form, tabs, questions or a price switch twice in one page: they share ids. Pick another block of the category.

More: https://ui.tenso.co/docs/astro
