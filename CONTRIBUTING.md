# Contributing to tenso/ui

Thanks for helping. This guide is for working on tenso/ui itself. To use it in a project, see the
[README](./README.md) and the [docs](https://ui.tenso.co/docs).

The `AGENTS.md` files are the full reference for the repo's conventions: [the root one](./AGENTS.md) and one per
package ([core](./packages/core/AGENTS.md), [registry](./packages/registry/AGENTS.md), [cli](./packages/cli/AGENTS.md),
[web](./apps/web/AGENTS.md)). They are written for people and coding agents alike; the closest one to the file you edit
wins. This guide covers what you need to get going.

By taking part you agree to follow the [Code of Conduct](./CODE_OF_CONDUCT.md).

## Setup

You need Node.js 20 or later (the repo is developed on Node 22) and pnpm. Run everything from the repo root.

```bash
pnpm install
pnpm dev            # builds the packages and starts the docs at http://localhost:3000
```

## Structure

```
packages/
  core/       @tenso-ui/core: schemas for wireframe.json, registry items and themes (zod), the Radix Colors palette,
              the theme catalog and the base tokens
  registry/   @tenso-ui/registry: component source and the build to static JSON
  astro/      @tenso-ui/astro: native Astro version of every component, tested against the React one
  cli/        tenso-ui: the CLI (bins `tenso` and `tenso-ui`): create, init, add, add layout, add page, preset, list, view, diff, theme use/diff/create/options (installs Fontsource fonts), mcp
skills/
  tenso-ui/   The agent skill (SKILL.md, rules, evals). The CLI build copies it into packages/cli for npm
apps/
  web/        Docs site with Next.js + Fumadocs. Serves the registry at /r, previews at /preview,
              and the theme editor (/themes) and page builder (/builder)
styles/
  tokens.css  Token layer generated from packages/core/src/tokens.ts (`pnpm tokens`)
```

## Commands

```bash
pnpm install
pnpm build          # core → registry → CLI
pnpm test           # build + core, CLI and site tests
pnpm typecheck      # core build + every package
pnpm format         # Prettier on the whole repo (format:check to only check)
pnpm tokens         # regenerate styles/tokens.css
pnpm palette        # regenerate packages/core/src/palette.ts and palette-p3.ts from @radix-ui/colors
pnpm dev            # build + docs at http://localhost:3000
pnpm build:web      # production build of the site
pnpm previews       # production build + block screenshots for the docs cards
```

## Before you open a pull request

1. `pnpm format` (or at least `pnpm format:check`). Prettier skips `*.mdx`, so format the docs by hand in the same
   style.
2. `pnpm typecheck`
3. `pnpm test`
4. `pnpm build:web` when you touched components, `registry.json`, docs or the site.
5. Update the docs that describe what you changed (`apps/web/content/docs/**/*.mdx`), following the writing rules in
   [apps/web/AGENTS.md](./apps/web/AGENTS.md#writing-docs).

All code, comments, docs and commit messages are in English.

## Branches and commits

- One branch per change (`feat/…`, `fix/…`, `docs/…`, `chore/…`), opened as a pull request against `main`.
- Pull requests are squash-merged, so each change lands as one commit. Commits on your branch can be as small as you
  like.
- The pull request title becomes the commit message and follows
  [Conventional Commits](https://www.conventionalcommits.org): `feat: add pricing-4`, `fix(cli): …`, `docs: …`.
- Don't commit generated files: `dist/`, `.next/`, `apps/web/public/r`, `apps/web/public/schema` and
  `apps/web/public/fonts`. Do commit block screenshots (`apps/web/public/previews/*.webp`).

## Third-party code

Code, data or icon paths copied from another project need an entry in [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)
with its license. Plain npm dependencies don't need one, and the Credits in the README are the maintainer's call. Edit
the root `LICENSE` and `THIRD_PARTY_NOTICES.md` and copy them to `packages/cli` (a test checks they match), since npm
only packs that folder.

## Colors

Theme colors are [Radix Colors](https://www.radix-ui.com/colors) 3.0.0 scales,
stored as OKLCH in `packages/core/src/palette.ts`. That file is generated: to
update Radix or add a scale, change `packages/core/scripts/palette-source.ts`
(or the pinned `@radix-ui/colors` devDependency of `packages/core`) and run
`pnpm palette`. Each color token sits on the step Radix gives its role
(`colorTokens` in `packages/core/src/theme-catalog.ts`), and
`packages/core/test/colors.test.ts` checks the APCA contrast of every theme in
light and dark mode.

## Fonts on the site

The previews, /themes and /builder use the same Fontsource packages that
`tenso theme use` installs, listed as devDependencies of `apps/web`.
`scripts/sync-fonts.mjs` runs before `dev` and `build` and copies one Latin
woff2 per catalog font to `apps/web/public/fonts` (generated, not committed).
To add a font, append it to `packages/core/src/theme-catalog.ts`, then
`pnpm --filter web add -D <its Fontsource package>`; the script fails if a
catalog font has no package.

## Block screenshots

Each block category page in the docs shows its blocks as cards with a
screenshot, in light and dark, and /builder shows one of each page template
(`template-<id>`, from `apps/web/src/lib/templates.json`). The screenshots live in
`apps/web/public/previews/` and are committed, because the deploy build has no
browser to take them.

```bash
pnpm --filter web exec playwright install chromium   # once
pnpm previews                                        # every block
pnpm build:web && pnpm --filter web previews hero-1  # only some blocks
```

`pnpm previews` builds the site, starts it and, for each block, opens
`/preview/<name>` at 1280px wide inside a rounded frame, with a margin on top
and both sides over a light or dark background and the page cut off at the
bottom. It saves `<name>-light.webp` and `<name>-dark.webp` at 1280×800.
The site build warns about blocks that have no screenshot yet, and their cards
show a placeholder until they do.

The size lives in `apps/web/previews.config.json` (`width`, `height` in CSS
pixels and `scale`). The site reads the same file for the cards' aspect ratio
and the desktop preview width, so change it there to change it everywhere. For
a one-off run, `PREVIEWS_WIDTH`, `PREVIEWS_HEIGHT` and `PREVIEWS_SCALE`
override it; the script warns if that changes the aspect ratio.

Without a local browser, say so in your pull request: a maintainer can run the
**Previews** workflow from the repo's Actions tab. It takes the screenshots on
GitHub (leave the input empty for all of them, or list names such as
`navbar-1 template-home`) and opens a pull request with the new files. GitHub
only lets the workflow open that pull request when Settings → Actions → General
→ "Allow GitHub Actions to create and approve pull requests" is on; otherwise it
still pushes a `chore/previews-*` branch.

## Try the CLI against the local registry

```bash
pnpm build
cd /path/to/a/next-project-with-tailwind-v4
node /path/to/ui/packages/cli/dist/index.js init --yes
```

Point the CLI at the local build with `TENSO_REGISTRY_URL` (it overrides the
`@tenso-ui` registry for that run, without touching `wireframe.json`):

```bash
export TENSO_REGISTRY_URL=file:///path/to/ui/packages/registry/dist/r/{name}.json
node /path/to/ui/packages/cli/dist/index.js list
node /path/to/ui/packages/cli/dist/index.js add navbar-1 hero-1 footer-1
node /path/to/ui/packages/cli/dist/index.js view pricing-1
node /path/to/ui/packages/cli/dist/index.js diff
```

`TENSO_REGISTRY_URL=http://localhost:3000/r/{name}.json` works the same with
`pnpm dev` running.

`create` makes a new project and uses the same override, so you can try the
whole flow before the registry is deployed:

```bash
cd /tmp
node /path/to/ui/packages/cli/dist/index.js create my-site --app vite --pm pnpm --yes
```

## How the registry is built

`packages/registry/registry.json` lists each item with its source file in
`packages/registry/src`. The source uses real aliases (`@/components/ui/button`,
`@/lib/utils`) so it can be typechecked and previewed. `pnpm build:registry`:

- rewrites those imports to placeholders (`{{ui}}`, `{{blocks}}`, `{{utils}}`),
- derives `registryDependencies` from the imports,
- adds a `preview` URL (`<homepage>/preview/<name>`) to primitives and blocks,
- fails if a file uses a relative import or a package its item doesn't list in `dependencies`,
- writes `dist/r/<name>.json`, `dist/r/index.json` and `dist/wireframe.schema.json`.

The CLI replaces the placeholders with the aliases in the project's
`wireframe.json` and never writes outside the project root.

## Component contract

- The only runtime dependency besides React is the `cn` package (a clsx +
  tailwind-merge replacement), used through `lib/utils.ts`. `tenso add`
  installs it.
- Only token classes (`bg-primary`, `border-border`, `rounded-md`). Colors,
  radius and fonts live in the token layer.
- Every part exposes `data-slot` (plus `data-variant`, `data-size`,
  `data-side` where relevant). That API stays when a behavior engine is added.
- Native interactivity: Accordion uses `<details>`, Dialog and the mobile menu
  use `<dialog>`.

The full rules, with what to copy when in doubt, are in
[packages/registry/AGENTS.md](./packages/registry/AGENTS.md#component-contract).

## Publishing the CLI

Releases are published by the maintainer. `@tenso-ui/core` is bundled into `packages/cli/dist/index.js` (esbuild), so
only `tenso-ui` goes to npm; the packages in the CLI's `dependencies` stay external.

```bash
cd packages/cli
pnpm pack          # check the tarball: dist/index.js, package.json, README.md, LICENSE, THIRD_PARTY_NOTICES.md, skills/
pnpm publish       # runs the full build first (prepublishOnly)
```

Use `pnpm publish`, not `npm publish`, so `workspace:*` is rewritten. Each release gets a tag (`v0.1.0`). One that
brings something new also gets an entry in `apps/web/content/changelog/<version>.mdx`; one with only fixes doesn't.
