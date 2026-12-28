# AGENTS.md

tenso/ui is a CLI and a set of wireframe components for building websites, in the spirit of shadcn/ui. The `tenso` CLI copies the source of primitives (button, card, dialog…) and website blocks (navbar, hero, pricing, footer…) into the user's project. It is not a runtime library: once copied, the code belongs to the user.

- npm package: `tenso-ui` (command `tenso`). Display name: **tenso/ui**. Site and registry: https://ui.tenso.co
- Stage 1 (current): working CLI + docs site to browse components, create projects and add components, page presets (`tenso add page <route> <code>`, codes are sqids of permanent registry ids) a local MCP server (`tenso mcp`) for AI agents, and two editors on the site: /themes (theme generator that hands out theme ids) and /builder (page builder that hands out layout and page preset codes). React for Next.js, React Router, TanStack Start, Astro and Vite apps, and native Astro (experimental). No behavior engine and no third-party UI dependencies.
- Later stages: paid blocks served from an auth-gated registry route, other frameworks (Vue and Nuxt next).

Each part of the repo has its own AGENTS.md with the details. The closest one to the file you are editing wins.

| Path                | What it is                                                                                                               | Details                                                    |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------- |
| `packages/core`     | `@tenso-ui/core`: zod schemas (wireframe.json, registry items, themes), Radix Colors palette, token layer, theme catalog | [packages/core/AGENTS.md](packages/core/AGENTS.md)         |
| `packages/registry` | `@tenso-ui/registry`: component source and the build to static JSON                                                      | [packages/registry/AGENTS.md](packages/registry/AGENTS.md) |
| `packages/astro`    | `@tenso-ui/astro`: native Astro version of every component (experimental), added to the registry build                   | [packages/astro/AGENTS.md](packages/astro/AGENTS.md)       |
| `packages/cli`      | `tenso-ui`: the CLI, bundled with esbuild                                                                                | [packages/cli/AGENTS.md](packages/cli/AGENTS.md)           |
| `apps/web`          | Docs site (Next.js 16 + Fumadocs). Serves the registry at `/r` and previews at `/preview`                                | [apps/web/AGENTS.md](apps/web/AGENTS.md)                   |
| `skills/tenso-ui`   | The agent skill: `SKILL.md`, `rules/`, `evals/`. Copied into `packages/cli/skills` by the CLI build                      | [skills section](#agent-skill)                             |
| `styles/tokens.css` | Token layer generated from `packages/core/src/tokens.ts`. Never edit by hand                                             | `pnpm tokens`                                              |

## Setup and commands

pnpm workspace, Node 20+ (developed on Node 22). Run everything from the repo root.

```bash
pnpm install
pnpm build          # core → registry → CLI (in that order; later packages read the earlier builds)
pnpm typecheck      # core build + every package
pnpm test           # build + core, Astro, CLI and site tests (node:test via tsx)
pnpm dev            # build + docs at http://localhost:3000
pnpm build:web      # build + production build of the site
pnpm previews       # build:web + Playwright screenshots of every block and page template
pnpm tokens         # regenerate styles/tokens.css
pnpm palette        # regenerate packages/core/src/palette.ts from @radix-ui/colors
pnpm format         # Prettier on the whole repo (format:check only checks)
```

Dependency order matters: the registry build and the CLI import `@tenso-ui/core` from its `dist/`, so after changing anything in `packages/core` run `pnpm build` (or `pnpm --filter @tenso-ui/core build`) before typechecking or testing a single package; the root `pnpm typecheck` and `pnpm test` build it first.

## Before you finish a change

1. `pnpm format` (or at least `pnpm format:check`)
2. `pnpm typecheck`
3. `pnpm test`
4. `pnpm build:web` when you touched components, registry.json, docs or the site
5. Update the docs that describe what you changed: `apps/web/content/docs/**/*.mdx` and, for repo workflow, `CONTRIBUTING.md` (`README.md` is for people who use tenso/ui), following the writing rules in [apps/web/AGENTS.md](apps/web/AGENTS.md#writing-docs)

## Conventions

- **Language:** all code, comments, docs, commit messages, CLI output and package descriptions are in English.
- **TypeScript:** strict mode, ESM everywhere (`"type": "module"`). In Node packages (`core`, `cli`) local imports use the `.js` extension (`./config.js`), as NodeNext requires.
- **Zod v4** for every schema that crosses a boundary (wireframe.json, registry JSON, theme JSON). Parse at the edge, then trust the types.
- **Dependencies:** keep them minimal. Components use only React, or nothing in Astro, and the `cn` package. Don't add a UI or behavior library (Radix, Zag.js, Base UI…) without the owner's decision; stage 1 is dependency-free on purpose. `colorjs.io` and `bezier-easing` in core and the CLI are the owner's choice, for the port of Radix's custom palette generator.
- **Names:** registry items are kebab-case (`hero-1`), their React exports are PascalCase (`Hero1`). The config file is `wireframe.json`.
- **Comments:** explain why, not what. Keep JSDoc on exported functions and schemas.
- **Formatting:** Prettier (`.prettierrc.json`: 120 columns, double quotes, semicolons, trailing commas, 2-space indent). `.prettierignore` skips generated files and `*.mdx` (Prettier only parses MDX 1 and can break the docs' JSX), so format MDX by hand in the same style. Claude Code runs Prettier on every file it edits through the hook in `.claude/settings.json`; other agents run `pnpm format` before finishing. There is no linter yet.

## Git

- One branch per task (`feat/…`, `fix/…`, `docs/…`, `chore/…`), opened as a pull request and squash-merged into `main`, so each task lands as one commit. Commits on the branch can be as small as needed.
- The squash commit (the PR title) follows Conventional Commits: `feat: add tenso mcp`, `fix(cli): …`, `docs: …`, `chore: …`. Imperative, in English, with a short body that explains why.
- Never push directly to `main`, and never rewrite its history.
- Each CLI release gets a tag (`v0.1.0`). One that brings something new also gets an entry in `apps/web/content/changelog/<version>.mdx`; one with only fixes doesn't.
- Never commit `dist/`, `.next/`, `apps/web/public/r`, `apps/web/public/schema` or `apps/web/public/fonts` (generated). Do commit `apps/web/public/previews/*.webp`: the deploy build has no browser to take them.

## Agent skill

`skills/tenso-ui` is the skill agents install with `npx skills add xzit/tenso-ui`, or get with the npm package through `npx skills sync`. It follows the [Agent Skills](https://agentskills.io/specification) format: `name` matches the folder, `description` stays under 1024 characters and `SKILL.md` under 500 lines.

- It teaches judgment, not reference: options and flags stay in the docs, which it links.
- When a command, an option, an MCP tool or a rule it names changes, update `SKILL.md` and `rules/` in the same pull request (a CLI test checks that every command and tool it names exists), and add or adjust a case in `evals/evals.json`.
- Only describe what `main` ships.

## Things to know

- The sandbox or CI may not have Chromium; `pnpm previews` needs `pnpm --filter web exec playwright install chromium` once. Without a browser, the owner can run the Previews workflow (`.github/workflows/previews.yml`), which opens a pull request with the screenshots.
- The CLI can be pointed at a local registry with `TENSO_REGISTRY_URL=file:///<repo>/packages/registry/dist/r/{name}.json` (or `http://localhost:3000/r/{name}.json` with `pnpm dev`).
- Colors are Radix Colors 3.0.0 scales (`packages/core/src/palette.ts`, generated by `pnpm palette`, never edited by hand). Every color role sits on the step Radix gives its job; `COLOR_ROLES` and `colorTokens` in `packages/core/src/theme-catalog.ts` are the map, and `packages/core/test/colors.test.ts` checks the APCA contrast of every theme.
- License: MIT (`LICENSE`). `LICENSE` and `THIRD_PARTY_NOTICES.md` are copied into `packages/cli` for npm; edit the root ones and copy them (a CLI test checks they match). Third-party code or data that the CLI or the registry ships (Radix Colors, Radix Themes' radius factors, Radix's custom palette generator, Lucide's icon paths) needs an entry in `THIRD_PARTY_NOTICES.md`, and so does code the site copies. Plain npm dependencies don't. The Credits of `README.md` and `apps/web/content/docs/(guide)/index.mdx` are the owner's call: don't add or remove names without asking.
