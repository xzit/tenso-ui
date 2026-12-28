# Theming

A theme sets the gray, the theme color, the fonts, the radius, the field style, the headings and the shadows by writing CSS variables into the token layer. It never touches components.

## Change the look with a theme

**Incorrect:** replacing `rounded-md` with `rounded-full` in every button, or adding a font family to each heading.

**Correct:**

```bash
npx tenso-ui theme create --radius full --heading lora
```

## Start from a style that fits the site

Each style has a description of the kind of site it suits. Read them and pick the closest, then change only what the user asked for.

```bash
npx tenso-ui theme options --json   # or list_theme_options
```

**Incorrect:** building every pick by hand from the neutral look when the user only said "a calm site for a clinic".

**Correct:**

```json
{ "style": "Care" }
```

The picks are `base` (gray), `color`, `body`, `heading`, `radius`, `fields`, `headingWeight`, `headingTracking`, `headingScale` and `shadow` (`--heading-weight`, `--heading-tracking`, `--heading-scale` on the CLI). Take every value from `theme options`; don't invent font ids.

## Brand colors go in as hex

A brand color becomes the theme color, and its scale comes from Radix's custom palette generator.

**Incorrect:** writing `--primary: #2f7d6d` into the CSS, or picking the nearest named color.

**Correct:**

```bash
npx tenso-ui theme create --style Care --color "#2f7d6d"
```

```json
{ "style": "Care", "color": "#2f7d6d" }
```

Mid-tone colors can give weak text contrast on buttons. Check them after applying.

## Light and dark mode comes with tenso/ui

`theme-script` in the `<head>` follows the system and remembers the choice; `theme-toggle` is the button, and installs the script too, in `lib/theme-script`. `create` already sets up the script.

**Incorrect:** installing `next-themes`, or writing `dark:` classes in blocks.

**Correct:**

```tsx
<Navbar1>
  <ThemeToggle />
</Navbar1>
```

In Astro with React, the toggle needs its own `client:load`, even inside a navbar that has one: `<ThemeToggle client:load />`. With `ui: "astro"` it needs none; see [astro.md](astro.md).

In an existing project, add `<ThemeScript />` to the root document as https://ui.tenso.co/docs/theming#light-and-dark-mode shows for its framework.

## Preview, then apply

**Incorrect:** applying a theme without looking at what it changes.

**Correct:** `apply_theme` with `"dryRun": true` first (or `npx tenso-ui theme diff <id>`), then apply it. A theme id from https://ui.tenso.co/themes goes to `apply_theme` with `id`, or to:

```bash
npx tenso-ui theme use <id>
```

Every result has an id and a /themes link. Share the link, so the user can keep adjusting the theme there.

## Changing one token by hand

Only when no pick covers it. Set the role in the base layer with `--theme()` and a scale role, for the page and for `dark` and `light` sections, so classes still win:

```css
@layer base {
  :root,
  .light,
  .dark {
    --border: --theme(--color-gray-input);
  }
}
```
