# AGENTS.md: packages/cli

`tenso-ui` on npm, command `tenso`. It copies registry items into a user's project, sets up the token layer, applies themes and creates new projects. Built with esbuild into a single `dist/index.js`; `@tenso-ui/core` is bundled in, and only the packages in `dependencies` (commander, picocolors, prompts, sqids, zod, colorjs.io, bezier-easing, @modelcontextprotocol/server) stay external.

## Commands

```bash
pnpm build                                  # from the root: core → registry → CLI (tests need the built registry)
pnpm --filter tenso-ui test                 # node:test via tsx, test/*.test.ts
pnpm --filter tenso-ui typecheck
pnpm --filter tenso-ui dev list             # run from source with tsx
node packages/cli/dist/index.js <command>   # run the build
```

Try it against the local registry without deploying anything:

```bash
export TENSO_REGISTRY_URL="file://$PWD/packages/registry/dist/r/{name}.json"
cd /tmp && node <repo>/packages/cli/dist/index.js create my-site --app vite --pm pnpm --yes
cd /tmp && node <repo>/packages/cli/dist/index.js create rr-site --app react-router --layout KA5YQe --page /=j9wepu --page /pricing=GpU5c2 --yes
```

## Layout

```
src/index.ts             commander setup: options and descriptions of every command
src/commands/            one file per command: create, init, add, page (add page, add layout, preset), list, view, diff, theme, mcp
src/operations/add.ts    add logic with no console output (plan, write, install), shared by `add` and `mcp`
src/operations/page.ts   page presets: resolve a code, plan and write a page or the shared layout with one adapter per `app`
src/operations/theme.ts  plan and apply a theme to the token layer with no console output, shared by `theme` and `mcp`
src/operations/theme-script.ts  put the light/dark script in the root document of a new project (`create`) and in Astro files `add` writes
src/config.ts            read/write wireframe.json, resolve aliases to paths (an alias with no tsconfig `paths` match, "@/" included, fails)
src/registry-client.ts   fetch items (http, https, file://), TENSO_REGISTRY_URL override, Pro route
src/auth.ts              which site gets the account token (authOrigin), TENSO_API_KEY or a saved session as headers
src/installer.ts         resolve the dependency tree, replace {{placeholders}}, write files safely
src/css-theme.ts         edit CSS variable blocks and the managed font @import block
src/theme-client.ts      resolve a theme id by decoding it against the catalog, offline
src/package-manager.ts   detect pnpm/npm/yarn/bun from lockfiles, install packages
src/node-version.ts      stop `create` when the latest version of a framework refuses this Node.js (its engines.node, from npm)
src/project-paths.ts     read tsconfig/jsconfig paths (JSONC) to detect the alias prefix
src/credentials.ts       ~/.tenso/credentials.json for Pro items (no login command yet; TENSO_HOME moves it, for tests)
src/line-diff.ts         line diff and unified patch output for `tenso diff`
src/colors.ts            picocolors for stdout and stderr, on only for a terminal (never from a --color option)
src/invocation.ts        tensoCommand(): the command to suggest in hints, matching how the CLI was run (npx tenso-ui, pnpm dlx tenso-ui, pnpm exec tenso for a project copy, tenso…)
test/cli.test.ts         end-to-end tests on temp folders against packages/registry/dist
test/page.test.ts        preset vectors, frozen ids, add page and add layout for every app, Pro and retired blocks
test/mcp.test.ts         MCP tools through an in-memory client, plus one stdio run of the built CLI
test/pro.test.ts         Pro blocks locked or installed in add and diff, auth headers
test/registry-client.test.ts  registry connections the server closes: after a blocking install, and mid-request
test/package-manager.test.ts  package installs that exit with an error, with and without the packages in place
test/node-version.test.ts  the engines.node ranges create can read
test/package.test.ts     LICENSE and THIRD_PARTY_NOTICES.md match the repo's own (npm only packs this folder), and every dependency supports the CLI's oldest Node.js
```

## Rules

- **Safety:** never write outside the project root (`resolveTargetPath` rejects `../` and absolute targets). Never overwrite a component file the user already has without `--overwrite`, and `--overwrite` only replaces the items named on the command line: dependencies (such as `utils`) are kept unless named too. Only send a saved session or TENSO_API_KEY to `authOrigin()`: ui.tenso.co, or the origin of TENSO_REGISTRY_URL. Never to a registry from wireframe.json, which a project could point anywhere. Themes come only from the catalog (theme ids decode offline), so they can only install Fontsource packages.
- **Agents and scripts are users too:** every interactive prompt needs a non-interactive path (`--yes`), and commands that print data have `--json`. With `--yes`, fail with a clear message instead of prompting.
- **Don't throw on recoverable problems** such as a failed package install: print what failed and the exact command to run by hand, and keep going.
- **Command hints:** every "Run …" or "Next: …" in output, errors and MCP hints goes through `tensoCommand()` from `src/invocation.ts`, never a hardcoded `tenso …` or `npx tenso-ui …`. A bare `tenso` only works after a global install, and `npx tenso` runs an unrelated npm package. `--help` text is reference and keeps `tenso`.
- **Output:** short lines with picocolors, always through `pc` from `src/colors.ts` (never `import pc from "picocolors"`: it turns colors on for any `--color` in argv, such as `theme create --color`): green `✓` for done, yellow `⚠` for warnings, dim for details. Errors are `Error`s with a message that says what to do next.
- **Managed CSS:** the token layer starts at `TOKEN_LAYER_ANCHOR`; theme edits only touch variables after it. Font imports live between `/* tenso/ui fonts */` and `/* end tenso/ui fonts */`, right after the leading `@import` lines. Leave the rest of the user's CSS alone.
- **`ui` and `app`:** `init` detects `app` (`next`, `react-router`, `tanstack` for TanStack Start or TanStack Router's file routes, `astro`, `spa` for Vite without a router) and `ui` from `package.json`; `create` takes them as `--app` and `--ui` and writes them as picked. Without `--ui`, an app gets its first row in `STARTERS`: native in Astro, React in the rest. On the command line the single-page app is `vite` (`APP_NAMES` in `commands/create.ts`), but it stays `spa` in wireframe.json and the code: what places pages is having no file router, and a Vite project can have one (React Router, TanStack). `detectApp` checks TanStack before `vite` for that reason. `create` only runs the app and ui pairs in `STARTERS`; a new framework or library is a new row there, checked before the starter runs. `SUPPORTED_UI` lists what installs: `react`, and `astro` for native Astro, which `init` picks in an Astro project with no React or with `--ui astro`; items and files carry `ui`, and `filesForUi` keeps the ones of the project. The global CSS path per app is in `commands/init.ts`.
- **Theme, layout and pages are separate commands** (`theme use`, `add layout`, `add page`), because they change at different rates: a project may already have its theme or layout, while pages keep coming. Don't give one command a flag that writes another's resource; `create` is the only place that runs them together (layout before pages). A page renders inside the layout whenever the layout file exists; `add layout` names the pages written before it, which it never rewrites.
- **Pages:** `add page`, `add layout` and `create --page` only create files. Never edit the user's router or root layout; print the line to add instead. `--overwrite` replaces only the page (`add page`) or only the layout file (`add layout`): components already in the project are always kept (`tenso add <name> --overwrite` replaces them). Without it, an existing page stops `add page` before anything is installed, so no block is left without a page; an existing layout is kept and nothing is installed. Routes are static. Adapters live in `operations/page.ts`, one per `app`. Each block is written with its registry `example` as props (`jsxElementLines` in core), unless `--no-content` / `content: false`; a future `ui` gets its own writer for the same example.
- **`create`** runs the official starter (create-next-app, create-react-router, `@tanstack/cli create`, create-vite, create-astro), adds Tailwind v4 and the alias where missing, resets the starter CSS, runs `init`, loads the default font or `--theme`, and writes the `--page` pages (or a starter home page). The target folder must be empty. Every code and the theme id are checked before the starter runs, and so is Node.js for a framework that refuses older versions (`strictNode` in `STARTERS`); starter files are removed only when a page replaces them (`removeStarterFiles`), so `--no-example` still builds.
- **MCP (`tenso mcp`):** stdout carries JSON-RPC only. Tools return data instead of printing it; logic shared with a command lives in `src/operations/` with no console output, and package installs run with `quiet` so their output goes to stderr. A new tool needs a test in `test/mcp.test.ts` and a row in `apps/web/content/docs/(guide)/mcp.mdx`.
- **New command or option:** register it in `src/index.ts`, add tests, update `skills/tenso-ui` when it changes how agents should work, and document it in `apps/web/content/docs/(guide)/cli.mdx` (and `CONTRIBUTING.md` when it changes the dev workflow; `README.md` and this package's `README.md` when it changes how people use the CLI).

## Tests

Tests build real projects in temp folders and use the built registry through a `file://` registries entry. Pass `{ install: false }` (or `--skip-install`) wherever a command would install packages, so tests stay offline and fast. Add a test for each new behavior and each bug fix.

The Create workflow (`.github/workflows/create.yml`) packs the CLI and runs `create` and a build with every framework on Linux, macOS and Windows, with npm and the latest pnpm. It runs when `packages/` changes and every week, because the starters change on their own.

## Publishing

```bash
cd packages/cli
pnpm pack       # inspect the tarball: dist/index.js, package.json, README.md, LICENSE, THIRD_PARTY_NOTICES.md, skills/
pnpm publish    # prepublishOnly runs the full build
```

Use `pnpm publish`, never `npm publish`, so `workspace:*` versions are rewritten. Publishing is done by the owner.
