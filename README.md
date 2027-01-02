# tenso/ui

Free, open-source website blocks and primitives built with Tailwind CSS. The `tenso` CLI copies their source into your
project, so the code is yours to change. Theme them, lay out pages in a visual builder, and add the result with one
command.

[Docs](https://ui.tenso.co/docs) · [Blocks](https://ui.tenso.co/docs/blocks) · [Themes](https://ui.tenso.co/themes) ·
[Builder](https://ui.tenso.co/builder) · [npm](https://www.npmjs.com/package/tenso-ui)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="apps/web/public/previews/template-home-dark.webp">
  <source media="(prefers-color-scheme: light)" srcset="apps/web/public/previews/template-home-light.webp">
  <img alt="The home page template built with tenso/ui blocks" src="apps/web/public/previews/template-home-light.webp">
</picture>

## What you get

- **Blocks:** 66 full-width page sections in 22 categories, such as navbars, heroes, features, pricing, blog lists,
  product pages, carts and footers.
- **Primitives:** the 30 small pieces the blocks are built from, such as Button, Card, Input, Tabs, Accordion and
  Dialog.
- **Themes:** pick a color, gray, fonts, radius and field style on [/themes](https://ui.tenso.co/themes) and apply them
  with a short id.
- **Pages:** put a site together on [/builder](https://ui.tenso.co/builder) and add each page from a short code.
- **Agents:** a local MCP server, so Claude Code, Cursor or VS Code can search and add blocks for you.

Every component starts as a neutral wireframe and reads its colors, fonts and corners from one token layer in your CSS.
Components need only React or Astro, Tailwind CSS v4 and the small [`cn`](https://www.npmjs.com/package/cn) helper.

## Get started

### New project

```bash
npx tenso-ui create my-site
```

It asks for Next.js, React Router, TanStack Start, Vite or Astro (with React or native components), sets up Tailwind CSS
v4 and an import alias, and leaves a page with a navbar, hero and footer ready to run.

### Existing project

You need React 19 (or [Astro](https://ui.tenso.co/docs/astro) without it), Tailwind CSS v4 and an import alias such as
`"@/*": ["./src/*"]` in `tsconfig.json`.

```bash
npx tenso-ui init
npx tenso-ui add navbar-1 hero-1 footer-1
```

`init` creates `wireframe.json` and adds the token layer to your global CSS. `add` copies each block with the primitives
it uses and installs what it needs. Then import it like any other component:

```tsx
import { Hero1 } from "@/components/blocks/hero-1";

export default function Page() {
  return <Hero1 title="Your product, explained in one line" />;
}
```

Every block shows sample content when you pass no props, so you can lay out a page before the copy is ready. See
[Installation](https://ui.tenso.co/docs/installation) for each framework.

### Themes

Pick a theme on [/themes](https://ui.tenso.co/themes) and apply its id. It writes the values into your token layer and
installs the fonts:

```bash
npx tenso-ui theme use vomDzs17Nn
```

See [Theming](https://ui.tenso.co/docs/theming) for every pick and how to change the tokens by hand.

### Pages

Build a site on [/builder](https://ui.tenso.co/builder), then add the shared navbar and footer once and each page from
its code:

```bash
npx tenso-ui add layout KA5YQe
npx tenso-ui add page /pricing GpU5c2
```

A code is the whole page, so you can paste it in a message or a prompt. See
[Pages and layouts](https://ui.tenso.co/docs/pages).

## Running the CLI

The package is `tenso-ui` and the command is `tenso`. You don't need to install it: `npx tenso-ui`, `pnpm dlx tenso-ui`,
`yarn dlx tenso-ui` and `bunx tenso-ui` all work. Don't run `npx tenso`: `tenso` on npm is a different package.

To pin a version, install it as a dev dependency (`npm install -D tenso-ui`) and run it with `npx tenso-ui` or
`pnpm exec tenso`.

| Command                         | What it does                                                   |
| ------------------------------- | -------------------------------------------------------------- |
| `tenso create [name]`           | Create a new project with tenso/ui set up                      |
| `tenso init`                    | Create `wireframe.json` and add the token layer to your CSS    |
| `tenso add [items...]`          | Copy blocks and primitives into your project                   |
| `tenso add layout <code>`       | Add the shared navbar and footer from a layout code            |
| `tenso add page <route> <code>` | Add a page from a preset code                                  |
| `tenso theme use <id>`          | Apply a theme and install its fonts                            |
| `tenso diff [items...]`         | Compare your copies with the registry, to bring in updates     |
| `tenso list` / `tenso view`     | Browse the registry and read an item's source before adding it |
| `tenso mcp`                     | Start a local MCP server for AI agents                         |

Every command runs without prompts with `--yes`, and the ones that print data take `--json`. See
[CLI](https://ui.tenso.co/docs/cli) for every command and option.

## Use it with AI agents

`tenso mcp` lets your agent search, read and add blocks and apply themes. For Claude Code:

```bash
claude mcp add tenso --scope project -- npx -y tenso-ui mcp
```

Setup for Cursor, VS Code and other clients is in [MCP server](https://ui.tenso.co/docs/mcp).

The agent skill teaches agents how to choose blocks, fill them with your content and theme the site. It works in Claude
Code, Cursor, Codex and other agents that read [Agent Skills](https://agentskills.io):

```bash
npx skills add xzit/tenso-ui
```

See [Skills](https://ui.tenso.co/docs/skills). The docs are also listed for language models at
[/llms.txt](https://ui.tenso.co/llms.txt).

## Updates

Once copied, the code is yours. `tenso diff` shows what changed in the registry since you added a component, and you
decide what to bring in. Release notes are in the [changelog](https://ui.tenso.co/docs/changelog).

## Contributing

Issues and pull requests are welcome. [CONTRIBUTING.md](./CONTRIBUTING.md) explains how the repo is laid out, how to run
it locally and the rules components follow. Please read the [Code of Conduct](./CODE_OF_CONDUCT.md).

## Credits

tenso/ui builds on the work of others:

- [Tailwind CSS](https://tailwindcss.com), which every component is styled with. Themes build on its radius scale and
  shadows.
- [Radix UI](https://www.radix-ui.com), for the color scales of every theme, the radius factors and the generator behind
  custom theme colors.
- [shadcn/ui](https://ui.shadcn.com), for the idea of copying components into your project, and for
  [`cn`](https://github.com/shadcn-ui/cn), which the components use to join class names.
- [Fontsource](https://fontsource.org), for the self-hosted fonts that themes install.
- [Lucide](https://lucide.dev), for the icons drawn inline in the components and the icons of the site.

## License

MIT. See [LICENSE](./LICENSE). The color scales come from Radix Colors, the radius factors from Radix Themes and the
custom palette generator from the Radix website, all MIT. Some of the components' inline icons come from Lucide (ISC).
Theme fonts are installed from Fontsource under each font's own license. See
[THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).
