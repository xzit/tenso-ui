# AGENTS.md: apps/web

The docs site at https://ui.tenso.co: Next.js 16 (App Router, Turbopack) with Fumadocs (`@fumadocs/base-ui`, `fumadocs-mdx`). It documents the CLI, shows every primitive and block, hosts the /themes and /builder editors, serves the registry JSON at `/r/<name>.json`, the wireframe.json JSON Schema at `/schema/wireframe.json` and an index for AI agents at `/llms.txt`.

Read the Next.js block at the end of this file before writing Next.js code: this Next version differs from older ones.

## Commands

Run from the repo root, since the site depends on the built registry:

```bash
pnpm dev                                   # build packages + next dev on http://localhost:3000
pnpm build:web                             # build packages + next build (static pages)
pnpm previews                              # build:web + framed Playwright screenshots of every block and page template (WebP)
pnpm build:web && pnpm --filter web previews hero-1   # screenshots of some blocks only
pnpm --filter web typecheck
pnpm --filter web test                     # node:test via tsx, test/*.test.ts and *.test.tsx (project codes, storage, links, data-slot parts, code examples in the docs, block examples and primitives; number-field and auto-form need Chromium and are skipped without it)
```

`dev` and `build` first run `scripts/sync-registry.mjs` (registry and schema into `public/r` and `public/schema`) and `scripts/sync-fonts.mjs` (one woff2 per catalog font into `public/fonts`). Those folders are generated: don't edit or commit them. A font added to the catalog needs its Fontsource package in this app's devDependencies, or the script fails.

## Where things are

Each file's JSDoc explains how it works; this is where to look.

```
content/docs/                 MDX pages; meta.json files set the sidebar. (guide)/ is "Documentation", blocks/(<category>)/ and primitives/ are the component sections
content/changelog/            one <version>.mdx per release, shown at /docs/changelog
src/app/(docs)/               home, docs, /themes and /builder ((app)/), llms.txt, Open Graph images
src/app/(preview)/preview/    bare pages that render one component or a page of blocks, for iframes and screenshots
src/previews/                 preview registry: name → component (primitives through demos in primitives.tsx)
src/components/preview/       PreviewFrame, ThemeBridge, BlocksPreview, DocsPreview: the iframe previews and their protocol
src/components/editor/        /themes and /builder
src/lib/                      project.ts and project-store.ts (the builder's project), recent-colors.ts (the color picker's recent colors), preview-protocol.ts, preview-settings.ts, templates.json, metadata.ts, og.tsx, registry readers
public/previews/              <block>-light.webp and <block>-dark.webp screenshots (committed)
public/examples/              images for the demos (committed)
previews.config.json          screenshot size, shared by capture-previews.mjs and the site
scripts/                      sync-registry.mjs, sync-fonts.mjs, capture-previews.mjs
test/                         tests of src/lib and of the docs content (no Next; only number-field.test.tsx and auto-form.test.tsx open a browser)
```

Imports: `~/` is this app's `src/`. `@/components/ui`, `@/components/blocks` and `@/lib` point at `packages/registry/src`, so the site renders the real registry source.

## Rules

- **Two separate styles.** The docs chrome uses Fumadocs with the shadcn neutral theme (`src/app/(docs)/docs.css`); the previews use the tenso/ui token layer (`src/app/(preview)/preview.css`). Components are always shown through the `/preview` iframe, never imported into docs pages.
- **Previews never reload to change.** The theme and color mode go in the URL hash for the first paint and by `postMessage` after that (`src/lib/preview-protocol.ts`); both sides check the origin. Keep new preview options on the same path.
- **The editors run in the browser only** (their project lives in localStorage), behind `<Suspense>`. `src/components/editor/app-seo.tsx` is their server-rendered SEO section: keep it in step when their options change.
- **Theme options come from `@tenso-ui/core`**, never copied into the site. Styles (`THEME_STYLES` in `packages/core/src/theme-styles.ts`, shared with the CLI and the MCP server) only fill in options and can change freely; the reading order of segmented options lives in `theme-panel.tsx`.
- **Project storage and links are a contract.** `project.ts` reads older storage versions and links from before the layout; a format change bumps `STORAGE_VERSION`, keeps reading the old one and adds a test in `test/project.test.ts`.
- **Templates** are entries in `src/lib/templates.json` (route and blocks between the navbar and footer); run `pnpm previews` for their screenshots.
- **Small screens:** each editor panel's content is written once and rendered both in its side panel and in `MobilePanels`.
- **Screenshot sizes** come from `previews.config.json` (`PREVIEW_ASPECT_RATIO`), never a hard-coded `aspect-[…]`.
- **Metadata:** set it with `pageMetadata()` (`src/lib/metadata.ts`), never a bare object; Open Graph images come from `renderOgImage()` (`src/lib/og.tsx`). A new top-level page needs an `opengraph-image.tsx`.
- **SEO of component pages:** `seoTitle` (60 characters at most, with the " · tenso/ui" suffix) and `seoDescription` (under 160) in the frontmatter, framework-neutral (say Tailwind CSS, not React). Blocks: "Hero 1: two-column hero section for Tailwind CSS" (shorten the middle to fit) and the description plus "Built with Tailwind CSS. Add it to your project with one command."; primitives: "Tailwind CSS button component" and the description plus "A free Tailwind CSS component you add to your project with one command." Drop the end of the sentence when it doesn't fit.
- **Analytics:** Umami only in `src/app/(docs)/layout.tsx`, never in the `(preview)` layout, or every preview iframe would count as a page view. Keep to tracker options in both Umami v2 and v3. `.env.example` lists every variable; `NEXT_PUBLIC_*` values need a new deploy.
- **Dependencies:** dnd-kit is for the /builder layers list only. simple-icons is for framework logos only (the builder's framework cards in `app-picker.tsx`); import single icons by name, drawn with `currentColor`. `@base-ui/react` is for the site's interactive controls: Combobox (fonts), Select (styles), RadioGroup (segmented options, swatches, preview width), Menu (the ⋯ menu), Popover (the Add page form, the custom color picker), Tabs (page, panel and category tabs), Drawer (the editors' bottom sheets on small screens), Dialog and AlertDialog (`EditorDialog`, `ConfirmDialog`), Field (inputs with a hint or an error, so the input points at it) and Tooltip (through `Tip` in `src/components/tip.tsx`: name icon buttons with `Tip` and an `aria-label`, never `title`). Reach for it before writing roles and keyboard handling by hand. Keep it on the same version range as Fumadocs, which already ships it, so there is one copy; the registry components never use it. Import it directly rather than through Fumadocs' `ui/*` wrappers, with the shared classes in `controls.tsx`. No animation package: popups and dialogs grow in with the `animate-pop-*` and `animate-dialog-*` classes defined in docs.css (`pickerPopupClasses`, `popoverPopupClasses`, `dialogPopupClasses`), backdrops use Fumadocs' `animate-fd-fade-*`, the bottom sheets animate in docs.css, and confirmations use `ConfirmDialog`, never `confirm()`.
- **Docs sections** are root folders (`"root": true`) listed in `content/docs/meta.json` plus an entry in `SECTION_LINKS` (`src/lib/layout.shared.tsx`). Block category URLs stay flat (`/docs/blocks/hero`).

## Adding a component page

After adding the item in `packages/registry` (see its AGENTS.md):

1. Register it in `src/previews/index.tsx`: blocks with `block(Component)`, primitives with `primitive(Demo)` and a demo in `src/previews/primitives.tsx`, centered horizontally.
2. Write the page, copying an existing one. Block: `content/docs/blocks/(<category>)/<name>.mdx` with `full: true`, `<ComponentPreview>`, `<InstallCommand>`, a usage example and `<AutoTypeTable>`. Primitive: `content/docs/primitives/<name>.mdx` with the same parts, an entry in `primitives/meta.json` and a `## Parts` section listing every `data-slot`. A block that adds parts of its own (beyond its root and the primitives' parts) lists them in a `## Parts` section too; `test/parts.test.ts` checks both against the source. Sections go in this order: preview, `## Installation`, `## Usage`, `## Props`, `## Parts`. Under Props, a primitive with one table adds "It also takes every prop of `<x>`." after it; one with several tables introduces each with "`Name` takes these, plus every prop of `<x>`:"; one with no props of its own says "`Name` takes every prop of `<x>`." Blocks put each nested type in a `### Each <item>` table; link a primitive or block the first time the text names it.
3. Blocks: run `pnpm previews` (or `pnpm --filter web previews <name>` after `pnpm build:web`) and commit the two WebP files.
4. `pnpm build:web` must pass.

## Writing docs

- English, short sentences, task first. Show the command or code, then explain.
- Use `<CliCommand args="..." />` or `<InstallCommand name="..." />` for commands, so readers get npm/pnpm/yarn/bun tabs.
- A bare `tenso …` in prose or a synopsis names the command; it only runs after a global install. When prose tells the reader to run something, use `<CliCommand>`, or name the subcommand and link to it (``[`add`](/docs/cli#add) with `--overwrite` ``). Never write `npx tenso`: `tenso` on npm is another package.
- Every page has `title` and `description` (it also feeds `llms.txt`).
- Sidebar icons are lucide names in frontmatter (`icon: Terminal`).

### One home per fact

Each behavior is explained on one page; every other page says it in one line and links there. Before adding a paragraph, check that the fact isn't already explained elsewhere, and link instead.

| Topic                                                                | Home                                                                                                                                                      |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Commands, options and flags                                          | `(guide)/cli.mdx`: a reference, with the synopsis, a table of options and one or two sentences per command. Behavior lives on the topic page it links to. |
| What `add page` writes and keeps, presets, layouts, content as props | `(guide)/pages.mdx`                                                                                                                                       |
| Themes: picks, custom colors, color roles, light and dark mode       | `(guide)/theming.mdx`                                                                                                                                     |
| Names kept stable between versions                                   | `(guide)/contract.mdx`, which links to Theming for the tokens instead of listing them                                                                     |
| Installing the agent skill and what its files cover                  | `(guide)/skills.mdx`                                                                                                                                      |
| MCP setup and tools                                                  | `(guide)/mcp.mdx`: one line per tool, naming the CLI command it matches                                                                                   |
| Frameworks: what changes in each one                                 | `(guide)/react.mdx` and `(guide)/astro.mdx`, under Frameworks in the sidebar; what one component does differently shows in the tabs of its examples       |
| Behavior every block shares                                          | `blocks/index.mdx` and the contract                                                                                                                       |

- When a CLI command or option changes, update `cli.mdx` and the topic page that explains its behavior.
- Component pages stay short: one or two sentences under the usage example. A fact about one prop goes in its JSDoc. The contract states the naming rule for parts; the lists live on each component's page.

### Prose

- **One idea per paragraph.** A paragraph that lists three or more rules, conditions or cases becomes a list or a table. Options are always a table; what happens per framework or per state (kept, replaced) is a table.
- **Only what the reader can act on.** Leave out how things work inside: how an id is encoded, color formats, internal ordering, which layer re-declares what. That goes in a code comment. Keep the effect ("the id resolves offline"), drop the mechanism.
- **Count and link, don't enumerate** what another page lists (tools, categories, tokens, fonts).
- **No speculation** about features that don't exist yet.
- **Check claims against the code** when you generalize ("every command", "never", "always"); name the commands it applies to when it isn't all of them.
- **Keep heading anchors stable.** Other pages link to them: grep `content/` for `/docs/<page>#` before renaming a heading.

### Components for structure

Registered in `src/components/mdx.tsx`:

- `<Steps>` / `<Step>` for a sequence the reader follows in order, such as a setup.
- `<Tabs>` / `<Tab>` only for code, when the reader needs one of three or more versions, such as the config of each MCP client. Text goes outside, and two alternatives are two sections. Examples of the frameworks don't need them: see Code examples.
- `<Callout type="warn">` for a pitfall that stops the reader (a file to move first); a plain `<Callout>` for a short set of rules. Not for ordinary notes.
- `<Accordions>` / `<Accordion title="...">` for reference most readers skip: token tables, full JSON outputs.

### Code examples

- **Code examples match the components.** A `tsx` block with a file title (`title="app/page.tsx"`) is a whole file a reader can paste: imports, a default export, and only props the component has. `test/snippets.test.ts` compiles every one against the registry source, with stubs for `./actions`, `./icons` and `.mdx` imports (add a stub there for a new local import). A fragment, such as one element, goes in a `tsx` block without a title. When a component's props or exports change, update the examples that use it in the same change. An `astro` block titled `src/pages/…` or `src/components/…` is checked the same way by the tests of `packages/astro`. The React and Astro tabs of the preview show the registry files themselves, so they never need editing.

- **A framework is a tab, not a paragraph.** Blocks of code in a row with `tab` become tabs, and `tab-group="ui"` on the first one makes every example of the site follow the reader's pick. A new framework is one more block with its `tab`. Every component example has a tab for each framework, unless its code is the same in all of them. Prose says what is true in every tab; a rule of one framework goes in its guide.

  ````md
  ```tsx title="app/page.tsx" tab="React" tab-group="ui"

  ```

  ```astro title="src/pages/index.astro" tab="Astro"

  ```
  ````

### Changelog

One `content/changelog/<version>.mdx` per release that brings something new (`version`, `title`, `date`). Releases with only fixes have none.

- Group entries by what the reader can do (components, pages, themes, AI agents…), never by package of the repo.
- One or two sentences per bullet: what changed and why it matters, with a link to the page that explains it. No internals.
- The `title` says what the release brings in a few words, in lowercase because it follows the version ("0.2.0: dark mode, carts and product variants"). Use the same words in the pill of the home page.
- Verify counts (items, categories, fonts, colors) against `packages/registry/registry.json` and `@tenso-ui/core`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
