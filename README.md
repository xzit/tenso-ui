# tenso/ui

Wireframe components for building websites: primitives and blocks that the
`tenso` CLI copies into your project. It isn't a library you install; the code
lives in your repo. Docs at https://ui.tenso.co (source in `apps/web`).

The copy-the-source model comes from [shadcn/ui](https://ui.shadcn.com), but
tenso/ui doesn't use it: it has its own config, primitives and CLI.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="apps/web/public/previews/template-home-dark.webp">
  <source media="(prefers-color-scheme: light)" srcset="apps/web/public/previews/template-home-light.webp">
  <img alt="The home page template built with tenso/ui blocks" src="apps/web/public/previews/template-home-light.webp">
</picture>

## Structure

```
packages/
  core/       @tenso-ui/core: schemas for wireframe.json, registry items and themes (zod), the Radix Colors palette,
              the theme catalog and the base tokens
  registry/   @tenso-ui/registry: component source and the build to static JSON
  cli/        tenso-ui: the CLI (bins `tenso` and `tenso-ui`): create, init, add, add layout, add page, preset, list, view, diff, theme use/diff/create/options (installs Fontsource fonts), mcp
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

Without a local browser, run the **Previews** workflow from the repo's Actions
tab. It takes the screenshots on GitHub (leave the input empty for all of them,
or list names such as `navbar-1 template-home`) and opens a pull request with
the new files. GitHub only lets the workflow open that pull request when
Settings → Actions → General → "Allow GitHub Actions to create and approve pull
requests" is on; otherwise it still pushes a `chore/previews-*` branch.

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

## Publishing the CLI

`@tenso-ui/core` is bundled into `packages/cli/dist/index.js` (esbuild), so
only `tenso-ui` goes to npm. Its own dependencies (`zod`, `sqids`, `colorjs.io`,
`bezier-easing`) are listed in the CLI's `dependencies`.

```bash
cd packages/cli
pnpm pack          # check the tarball: dist/index.js, package.json, README.md, LICENSE, THIRD_PARTY_NOTICES.md
pnpm publish       # runs the full build first (prepublishOnly)
```

Use `pnpm publish`, not `npm publish`, so `workspace:*` is rewritten.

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

## Credits

- [Tailwind CSS](https://tailwindcss.com), which every component is styled with.
  Themes build on its radius scale and shadows.
- [Radix UI](https://www.radix-ui.com), for the color scales of every theme, the
  radius factors and the generator behind custom theme colors.
- [shadcn/ui](https://ui.shadcn.com), for the idea of copying components into
  your project instead of installing a library.
- [Fontsource](https://fontsource.org), for the self-hosted fonts that themes
  install.
- [Lucide](https://lucide.dev), for the icons drawn inline in the components
  and the icons of the site.

## License

MIT. See [LICENSE](./LICENSE). The color scales come from Radix Colors, the radius factors from Radix
Themes and the custom palette generator from the Radix website, all MIT. Some of the components' inline
icons come from Lucide (ISC). See [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).
