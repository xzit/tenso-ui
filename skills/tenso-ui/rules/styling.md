# Styling

Rules for any markup you write next to tenso/ui components: a section built by hand, a wrapper, a page. Components read the theme through color roles and tokens, so your code should too.

## Color roles, never scale steps

Roles are named by their job and follow every theme and both modes. The numbered steps behind them (`--gray-6`, `--primary-9`) are theme internals that change with every theme.

**Incorrect:**

```tsx
<div className="bg-(--primary-9) text-(--gray-12)">…</div>
<div className="bg-blue-600 text-white">…</div>
<div style={{ background: "#2f7d6d" }}>…</div>
```

**Correct:**

```tsx
<div className="bg-primary text-primary-foreground">…</div>
```

| Use                            | Classes                                                                 |
| ------------------------------ | ----------------------------------------------------------------------- |
| Pages and sections             | `bg-background text-foreground`                                         |
| Cards                          | `border border-border bg-surface shadow-(--surface-shadow)`             |
| Soft fills                     | `bg-muted`                                                              |
| Secondary text                 | `text-muted-foreground`                                                 |
| Solid buttons, selected states | `bg-primary text-primary-foreground`                                    |
| Tinted badges and icons        | `bg-primary-muted text-primary-muted-foreground`                        |
| Field and outline borders      | `border-input`                                                          |
| Focus                          | `focus-visible:outline-2 focus-visible:outline-ring`                    |
| Error text                     | `text-destructive-muted-foreground`                                     |
| Error alerts                   | `bg-destructive-muted border-destructive-border`                        |
| Delete buttons                 | `bg-destructive text-destructive-foreground hover:bg-destructive-hover` |

Every scale has the same roles (`primary-surface`, `destructive-ring`…). The full list is at https://ui.tenso.co/docs/theming.

## States use state roles, not opacity

**Incorrect:** `hover:bg-primary/90`, `hover:opacity-80`

**Correct:** `hover:bg-primary-hover`, `hover:bg-muted active:bg-muted-hover`

## No dark: classes

Roles already change with light and dark mode. To flip one band, add `dark` or `light` as a plain class on the section.

**Incorrect:** `<section className="bg-white dark:bg-zinc-900 text-black dark:text-white">`

**Correct:**

```tsx
<section className="bg-background text-foreground">…</section>
<Stats1 className="dark" />
```

For a band in another color, set roles with `--theme()` on the section:

```tsx
<Features1 className="bg-background [--background:--theme(--color-gray-surface)] [--surface:--theme(--color-gray-background)]" />
```

Set a role to a scale role (`gray-surface`), not a default role (`surface`). When you set `--foreground`, add `text-foreground` to the same element. Check the contrast yourself.

## Use the primitives

In a section you write, use the primitives already in the project so it follows the theme's fonts, corners and fields. A control with a label goes in `Field`, which also shows its error.

**Incorrect:**

```tsx
<h2 className="text-3xl font-bold">Our services</h2>
<button className="rounded-lg bg-primary px-4 py-2">Book</button>
<input className="rounded border px-3 py-2" />
```

**Correct:**

```tsx
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Input } from "@/components/ui/input";

<Heading size="title">Our services</Heading>
<Button>Book</Button>
<Input placeholder="Email" />
```

- `Heading` takes `size` (`display` for page titles, `title`, `subtitle`) and `as` (`h1`…`h6`), picked by the page outline, not by the size.
- Controls you draw yourself use `rounded-control`, so they follow the theme's radius.
- `cn` comes from the `utils` alias in `wireframe.json` (usually `@/lib/utils`).
- Add no UI or behavior library for tenso/ui's sake. Primitives use native HTML (`<details>`, `<dialog>`).

## Section edges

Only navbars and page headers draw a bottom border, and only footers a top border, so stacked sections never show a double line.

**Incorrect:** `<section className="border-y border-border">` on every section you write.

**Correct:** no edge border on body sections. Add one with `border-t` or `border-b` only where the user asks for a line.

## Responsive

Mobile first. Check every section at 375px and at 1280px.
