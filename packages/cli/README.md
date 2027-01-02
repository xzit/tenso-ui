# tenso/ui

Copy wireframe primitives and website blocks into your project. You own the
code: `tenso` writes the source files into your repo, and you theme them with
tokens in your global CSS.

Docs and the full catalog: https://ui.tenso.co

## Requirements

- Node.js 22.12 or later
- React with Tailwind CSS v4 (Next.js App Router, React Router, TanStack Start, Astro or Vite), or Astro without React
  ([native components](https://ui.tenso.co/docs/astro), experimental)
- A path alias in `tsconfig.json`, such as `"@/*": ["./src/*"]` (the
  create-next-app default)

## Get started

Start a new project:

```bash
npx tenso-ui create my-site
```

Or set up a project you already have:

```bash
npx tenso-ui init
```

`init` creates `wireframe.json`, adds the tenso/ui token layer to your global
CSS and shows where components will be written. It reads the `paths` in
`tsconfig.json` (or `jsconfig.json`), so projects with and without a `src/`
directory both work.

Then add primitives and blocks:

```bash
npx tenso-ui add navbar-1 hero-1 footer-1
```

Each item brings the primitives it uses and installs its npm dependencies.

Or add the shared navbar and footer from a layout code, once, and then whole
pages from preset codes:

```bash
npx tenso-ui add layout KA5YQe
npx tenso-ui add page /pricing GpU5c2
```

## Running it

The package is `tenso-ui` and the command is `tenso`. You don't need to install
it: `npx tenso-ui`, `pnpm dlx tenso-ui`, `yarn dlx tenso-ui` and
`bunx tenso-ui` all work. Never run `npx tenso`: `tenso` on npm is a different
package.

To pin the version a project uses, install it as a dev dependency
(`npm install -D tenso-ui`) and run it with `npx tenso-ui`, `pnpm exec tenso`,
`yarn tenso`, `bun run tenso` or `tenso` in `package.json` scripts. A global
install (`npm install -g tenso-ui`) puts `tenso` on your PATH. The commands the
CLI suggests in its messages use the runner you started it with.

## Commands

The table uses the command name, `tenso`; run it as above.

| Command                               | What it does                                                                                                                                                                                 |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tenso create [name]`                 | Create a Next.js, React Router, TanStack Start, Vite or Astro project (`--app`, `--ui`, `--pm`, `--layout <code>`, `--page /route=code`, `--theme`, `--no-content`, `--no-example`, `--yes`) |
| `tenso init [--yes]`                  | Create `wireframe.json` and add the token layer to your CSS                                                                                                                                  |
| `tenso add [items...]`                | Copy items into your project (`--dry-run`, `--overwrite`, `--skip-install`, `--yes`)                                                                                                         |
| `tenso add layout <code>`             | Add the shared layout with a layout code's navbar and footer (`--no-content`, `--overwrite`, `--dry-run`, `--skip-install`, `--json`)                                                        |
| `tenso add page <route> <code>`       | Add a page from a preset code, inside the layout if there is one (`--no-content`, `--overwrite`, `--dry-run`, `--skip-install`, `--json`)                                                    |
| `tenso preset <code> [--json]`        | Show the blocks in a preset code                                                                                                                                                             |
| `tenso list [--type <type>] [--json]` | List what the registry has                                                                                                                                                                   |
| `tenso view <items...> [--json]`      | Show an item's details, dependencies and source without installing it                                                                                                                        |
| `tenso diff [items...] [--json]`      | Compare your copies with the registry                                                                                                                                                        |
| `tenso theme use <id>`                | Apply a theme to your token layer and install its fonts (`--skip-install`)                                                                                                                   |
| `tenso theme diff <id>`               | Show what a theme would change                                                                                                                                                               |
| `tenso theme create`                  | Build a theme from a style and picks, print its id and apply it (`--style`, `--color`, `--print`, `--json`…)                                                                                 |
| `tenso theme options`                 | List the styles and the values each pick takes (`--json`)                                                                                                                                    |
| `tenso mcp [--cwd <dir>]`             | Start a local MCP server for AI agents                                                                                                                                                       |

Every command can run from scripts and AI agents: `--yes` skips the prompts of
`create`, `init` and `add`, and `--json` makes the output of `list`, `view`,
`diff`, `preset`, `add layout`, `add page`, `theme create` and `theme options`
machine-readable.

## MCP

`tenso mcp` starts a local MCP server over stdio, so agents in Claude Code,
Cursor, VS Code and other clients can search, read and add items. For Claude
Code, add it to your project with:

```bash
claude mcp add tenso --scope project -- npx -y tenso-ui mcp
```

Setup for other clients and the list of tools: https://ui.tenso.co/docs/mcp

## Skill

This package ships the tenso/ui agent skill, which teaches agents how to choose
blocks, fill them and theme a site. Set it up with:

```bash
npx skills add xzit/tenso-ui
```

or, with `tenso-ui` installed in the project, `npx skills sync -y`. More:
https://ui.tenso.co/docs/skills

## wireframe.json

```json
{
  "$schema": "https://ui.tenso.co/schema/wireframe.json",
  "ui": "react",
  "app": "next",
  "tailwind": { "css": "src/app/globals.css" },
  "aliases": {
    "components": "@/components",
    "ui": "@/components/ui",
    "blocks": "@/components/blocks",
    "utils": "@/lib/utils",
    "hooks": "@/hooks"
  },
  "registries": { "@tenso-ui": "https://ui.tenso.co/r/{name}.json" }
}
```

Aliases are import paths. `tenso` maps them to folders with your tsconfig
`paths`, so `@/components/ui` lands in `src/components/ui` when `@/*` points to
`./src/*`.

## Other registries

Add more namespaces under `registries` and install with
`npx tenso-ui add @acme/navbar`.
To point the default registry somewhere else for one run, for example a local
build of the docs site:

```bash
TENSO_REGISTRY_URL=http://localhost:3000/r/{name}.json npx tenso-ui add hero-1
```

## License

MIT

Theme colors are Radix Colors' scales, the radius factors come from Radix
Themes and custom theme colors from a port of Radix's custom palette
generator, all MIT. Some of the components' inline icons come from Lucide
(ISC). Theme fonts are installed from Fontsource under each font's own
license. See THIRD_PARTY_NOTICES.md.
