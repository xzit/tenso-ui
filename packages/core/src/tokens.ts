/**
 * Single source of the base tokens. `tenso init` writes this CSS into the
 * user's project, and styles/tokens.css is generated from it (`pnpm tokens`).
 * The default look is a neutral gray wireframe; `tenso theme use` adds the
 * brand.
 */
import {
  BASE_COLORS,
  COLOR_ROLES,
  colorRoleValue,
  colorTokens,
  FIELD_STYLES,
  HEADING_SCALES,
  HEADING_TRACKINGS,
  HEADING_WEIGHTS,
  RADII,
  SHADOWS,
} from "./theme-catalog.js";

export const TOKEN_LAYER_ANCHOR = "tenso/ui — token layer";

/**
 * Selectors of the light and dark token blocks. Besides the page (`:root`, or
 * `.dark` on `<html>`), any element with the `light` or `dark` class takes that
 * mode's values, so `<Stats1 className="dark" />` is a dark band on a light
 * page: every token is declared again on that element, and the blocks also set
 * `color` and `color-scheme` there, since text inherits its color already
 * resolved from the page. `tenso theme use` finds the blocks by these exact
 * selectors, and the site's ThemeBridge writes the same ones with one more
 * :root so it outranks them: change all three together.
 */
export const LIGHT_SELECTOR = ":root, .light";
export const DARK_SELECTOR = ".dark";

const defaultRadius = RADII[0]!;
const defaultColors = colorTokens(BASE_COLORS[0]!);

/**
 * Colors are Radix Colors' Gray with no theme color, and the radius is the
 * default (medium) from the theme catalog. Corners are Tailwind's radius scale
 * (rounded-xs to rounded-4xl) times --radius-factor, as Radix Themes scales its
 * radius, so Medium (1) gives Tailwind's own values and None (0) squares
 * everything. Controls share one radius: buttons and toggle groups read
 * `rounded-control` (rounded-md, or a pill when --radius-full is 9999px, the
 * theme's Full radius); inputs and selects read `rounded-field`, which copies it unless the
 * Underline field style squares it, and textareas cap the field corners in
 * their own class, since several lines can't be a pill. Fonts stay on the system stack until `tenso theme use`
 * picks some. Cards and card-like panels read `shadow-(--surface-shadow)`
 * (none by default, set by the theme's shadow option) and set their own fill
 * (usually `bg-surface`) and border; headings read
 * `font-(--heading-weight) tracking-(--heading-tracking)` next to
 * `font-heading`.
 *
 * Colors come in two layers. Sources are the Radix scales, --gray-*,
 * --primary-* and --destructive-*, plus the page and contrast colors
 * (colorTokens in the theme catalog): the only colors written in the token
 * blocks, and never used outside the theme. Roles are Tailwind colors that
 * read them: every scale has the same set (`bg-primary-surface`,
 * `border-destructive-ring`), and the default roles (`bg-surface`,
 * `border-border`, `outline-ring`) mix them, gray with a primary ring. Each
 * role's value spells out its whole chain (COLOR_ROLES), since Tailwind
 * inlines only one level of variables, so it resolves on the element that
 * uses it. Steps aren't Tailwind colors, so classes always name a role.
 * Fields (input, select, textarea, checkbox) draw `border-input` (gray alpha 7).
 * Inputs, selects and textareas draw `border-(length:--border-width-control)
 * border-field-edge border-b-field-bottom bg-field rounded-field`: the field colors mix --field
 * and the input role by the amounts of the theme's field style (FIELD_STYLES), so the
 * style changes from globals.css. The mix happens in each field, not in the
 * token blocks, so a field that sets --input (`aria-invalid:[--input:…]`)
 * recolors its own lines.
 * --border-width sets the width of every default 1px line; fields and outline
 * buttons draw `border-(length:--border-width-control)`, which never goes under
 * 1px. It is an arbitrary value, not a `border-control` utility, because cn()
 * reads an unknown `border-*` name as a color and drops it next to the field's
 * border color.
 * Heading sizes are three roles, `text-display` (hero and page titles),
 * `text-title` (section titles) and `text-subtitle` (smaller headings). Each
 * has a phone size it never goes under and grows with the screen up to a
 * maximum; --heading-scale multiplies that growth and maximum.
 *
 * Section colors are plain classes on a block: `bg-surface` for a surface
 * band, `dark` or `light` for the other mode (LIGHT_SELECTOR, DARK_SELECTOR).
 * An element can also set a role to another
 * (`[--border:--theme(--color-primary-border)]`): roles are optional
 * variables, undefined until set, and every role reads them where it is used,
 * so the change reaches everything inside. `--theme()` writes the role's whole
 * chain, so it never reads a variable that isn't set.
 * Tokens whose value is a var() are written in both blocks, so they resolve
 * again in a `light` or `dark` section.
 */
export const baseTokens = {
  light: {
    "font-heading": "ui-sans-serif, system-ui, sans-serif",
    "font-body": "ui-sans-serif, system-ui, sans-serif",
    "font-mono": "ui-monospace, SFMono-Regular, monospace",
    ...defaultColors.light,
    "radius-factor": defaultRadius.factor,
    "radius-full": defaultRadius.full,
    // The larger of rounded-md and --radius-full, as Radix Themes' controls take max(radius, radius-full).
    "radius-control": "max(calc(0.375rem * var(--radius-factor)), var(--radius-full))",
    // Mode-independent, but in both blocks so --shadow-color resolves in light and dark sections.
    "surface-shadow": SHADOWS[0]!.value,
    // Not a theme option: change it in globals.css for thicker or no lines.
    "border-width": "1px",
    // Fields and outline buttons keep a line when the theme removes the others.
    "border-width-control": "max(1px, var(--border-width))",
    ...FIELD_STYLES[0]!.tokens,
    "heading-weight": HEADING_WEIGHTS[0]!.value,
    "heading-tracking": HEADING_TRACKINGS[0]!.value,
    "heading-scale": HEADING_SCALES[0]!.value,
  },
  dark: { ...defaultColors.dark, "surface-shadow": SHADOWS[0]!.value },
} satisfies { light: Record<string, string>; dark: Record<string, string> };

/** A token block, indented to sit inside `@layer base`. */
function block(selector: string, vars: Record<string, string>, properties: string[]) {
  const lines = [...properties, ...Object.entries(vars).map(([key, value]) => `--${key}: ${value};`)];
  return `  ${selector} {\n${lines.map((line) => `    ${line}`).join("\n")}\n  }`;
}

/** Plain properties of each token block: a `light` or `dark` element doesn't inherit its text color from the page. */
const MODE_PROPERTIES = {
  light: ["color-scheme: light;", `color: ${colorRoleValue("foreground")};`],
  dark: ["color-scheme: dark;", `color: ${colorRoleValue("foreground")};`],
};

/**
 * Heading size roles: [name, phone size, rem part of the growth, vw part of the
 * growth, maximum, line height]. At the default scale, display goes from 36px to
 * 56px, title from 30px to 36px and subtitle from 24px to 30px.
 */
const TEXT_ROLES: [string, string, string, string, string, string][] = [
  ["display", "2.25rem", "1.5rem", "2.5vw", "3.5rem", "1.1"],
  ["title", "1.875rem", "1.5rem", "1.2vw", "2.25rem", "1.2"],
  ["subtitle", "1.5rem", "1.25rem", "1vw", "1.875rem", "1.3"],
];

/**
 * Heading size values, set on the root so `var(--text-title)` also works at run
 * time (the Heading primitive reads them through arbitrary values that cn() keeps).
 */
function textRoleTokens(): Record<string, string> {
  return Object.fromEntries(
    TEXT_ROLES.flatMap(([name, min, base, growth, max, lineHeight]) => [
      [
        `text-${name}`,
        `clamp(${min}, calc(${base} + ${growth} * var(--heading-scale)), calc(${max} * var(--heading-scale)))`,
      ],
      [`text-${name}--line-height`, lineHeight],
    ]),
  );
}

/** Tailwind's default radius scale, which --radius-factor multiplies. */
const RADIUS_SCALE = [
  ["xs", "0.125rem"],
  ["sm", "0.25rem"],
  ["md", "0.375rem"],
  ["lg", "0.5rem"],
  ["xl", "0.75rem"],
  ["2xl", "1rem"],
  ["3xl", "1.5rem"],
  ["4xl", "2rem"],
] as const;

/** Full token layer CSS: values (:root, .dark) and their Tailwind v4 mapping. */
export function tokenLayerCss() {
  const themeInline = [
    "  --font-heading: var(--font-heading);",
    "  --font-body: var(--font-body);",
    "  --font-mono: var(--font-mono);",
    ...Object.keys(COLOR_ROLES).map((role) => `  --color-${role}: ${colorRoleValue(role)};`),
    "  --color-overlay: var(--overlay);",
    ...RADIUS_SCALE.map(([step, rem]) => `  --radius-${step}: calc(${rem} * var(--radius-factor));`),
    "  --radius-control: var(--radius-control);",
    "  --radius-field: var(--radius-field);",
    // Tailwind's border, border-* sides and divide-* read this for their 1px default.
    "  --default-border-width: var(--border-width);",
    // Field colors: --field-surface, --field and the input role of wherever the field sits, by the field style's amounts.
    "  --color-field: color-mix(in oklab, color-mix(in oklab, var(--field-surface) var(--field-fill-surface), var(--field)) var(--field-fill), transparent);",
    ...[
      ["field-edge", "var(--field-edge)"],
      ["field-bottom", "var(--field-bottom)"],
    ].map(
      ([key, amount]) => `  --color-${key}: color-mix(in oklab, ${colorRoleValue("input")} ${amount}, transparent);`,
    ),
    ...TEXT_ROLES.flatMap(([name]) => [
      `  --text-${name}: var(--text-${name});`,
      `  --text-${name}--line-height: var(--text-${name}--line-height);`,
    ]),
  ].join("\n");

  return (
    [
      `/* ${TOKEN_LAYER_ANCHOR} */`,
      `@theme inline {\n${themeInline}\n}`,
      [
        // In the base layer, so any utility on an element (`[--background:…]`, `bg-surface`) wins
        // over the tokens, even on an element that also has the `dark` or `light` class.
        "@layer base {",
        block(LIGHT_SELECTOR, { ...baseTokens.light, ...textRoleTokens() }, MODE_PROPERTIES.light),
        "",
        block(DARK_SELECTOR, baseTokens.dark, MODE_PROPERTIES.dark),
        "",
        "  body {\n    @apply bg-background text-foreground font-body;\n  }",
        "  h1,\n  h2,\n  h3,\n  h4 {\n    @apply font-heading;\n  }",
        "  html:has(dialog:modal) {\n    overflow: hidden;\n  }",
        // Navbars stick to the top, so in-page links stop below them.
        '  html:has([data-slot="navbar"]) {\n    scroll-padding-top: 4rem;\n  }',
        "}",
      ].join("\n"),
    ].join("\n\n") + "\n"
  );
}
