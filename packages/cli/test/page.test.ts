import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { decodePreset, encodePreset, encodePresetFromNames, PRESET_ALPHABET, PRESET_MIN_LENGTH } from "@tenso-ui/core";
import { addCommand } from "../src/commands/add.js";
import { parsePageSpecs, STARTER_LAYOUT, STARTER_PRESET } from "../src/commands/create.js";
import { detectApp, initCommand } from "../src/commands/init.js";
import { addLayoutCommand, addPageCommand, presetCommand } from "../src/commands/page.js";
import { loadConfig, saveConfig } from "../src/config.js";
import { planLayout, planPage, resolvePreset, routeSegments, runLayout, runPage } from "../src/operations/page.js";

const registryRoot = fileURLToPath(new URL("../../registry/", import.meta.url));
const registryDir = path.join(registryRoot, "dist/r");
const dirs: string[] = [];

/**
 * Block ids as released in 0.1.0. Ids are append-only: this list may only grow
 * through ids.json, never change. If this test fails, an id was changed,
 * reused or removed, which breaks every preset code already shared.
 */
const IDS_0_1_0: Record<string, number> = {
  "navbar-1": 1,
  "navbar-2": 2,
  "hero-1": 3,
  "hero-2": 4,
  "hero-3": 5,
  "logos-1": 6,
  "features-1": 7,
  "features-2": 8,
  "stats-1": 9,
  "testimonials-1": 10,
  "pricing-1": 11,
  "blog-list-1": 12,
  "blog-post-1": 13,
  "faq-1": 14,
  "cta-1": 15,
  "contact-1": 16,
  "footer-1": 17,
  "footer-2": 18,
  "navbar-3": 19,
  "header-1": 20,
  "header-2": 21,
  "header-3": 22,
  "product-list-1": 23,
  "product-list-2": 24,
  "product-list-3": 25,
  "product-detail-1": 26,
  "product-detail-2": 27,
  "product-detail-3": 28,
  "long-form-1": 29,
  "long-form-2": 30,
  "long-form-3": 31,
  "newsletter-1": 32,
  "newsletter-2": 33,
  "newsletter-3": 34,
  "grid-1": 35,
  "grid-2": 36,
  "grid-3": 37,
  "not-found-1": 38,
  "not-found-2": 39,
  "not-found-3": 40,
  "logos-2": 41,
  "logos-3": 42,
  "footer-3": 43,
  "features-3": 44,
  "stats-2": 45,
  "stats-3": 46,
  "testimonials-2": 47,
  "testimonials-3": 48,
  "pricing-2": 49,
  "pricing-3": 50,
  "cta-2": 51,
  "cta-3": 52,
  "faq-2": 53,
  "faq-3": 54,
  "contact-2": 55,
  "contact-3": 56,
  "blog-list-2": 57,
  "blog-list-3": 58,
  "blog-post-2": 59,
  "blog-post-3": 60,
};

function tempDir(prefix: string) {
  const dir = mkdtempSync(path.join(tmpdir(), prefix));
  dirs.push(dir);
  return dir;
}

/** A project with the given dependencies and extra files, set up with init and pointed at `registry`. */
async function project(deps: Record<string, string>, files: Record<string, string> = {}, registry = registryDir) {
  const dir = tempDir("tenso-page-");
  writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "demo", dependencies: deps }));
  // "@/" at the project root unless the test brings its own tsconfig.json.
  if (!files["tsconfig.json"]) {
    writeFileSync(path.join(dir, "tsconfig.json"), JSON.stringify({ compilerOptions: { paths: { "@/*": ["./*"] } } }));
  }
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    writeFileSync(path.join(dir, file), content);
  }
  await initCommand(dir, { yes: true });
  saveConfig(dir, { ...loadConfig(dir), registries: { "@tenso-ui": pathToFileURL(registry).href + "/{name}.json" } });
  return dir;
}

function read(dir: string, file: string) {
  return readFileSync(path.join(dir, file), "utf-8");
}

async function quiet<T>(run: () => Promise<T>) {
  const original = console.log;
  const lines: string[] = [];
  console.log = (...args: unknown[]) => void lines.push(args.join(" "));
  try {
    return { result: await run(), output: lines.join("\n") };
  } finally {
    console.log = original;
  }
}

const PAGE = encodePreset([1, 4, 11, 17]); // navbar-1, hero-2, pricing-1, footer-1
const MAIN = encodePreset([4, 11]); // hero-2, pricing-1
const LAYOUT = encodePreset([1, 17]); // navbar-1, footer-1

before(() => assert.ok(existsSync(registryDir), "build the registry first: pnpm build"));
after(() => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

describe("preset codes", () => {
  test("encode to the same codes as when 0.1.0 shipped", () => {
    // Known vectors: a new sqids version, alphabet or minimum length would change them.
    assert.equal(encodePreset([13, 15, 29]), "eH6Nla0C");
    assert.equal(STARTER_PRESET, "j9wepu");
    assert.equal(STARTER_LAYOUT, "KA5YQe");
    assert.equal(encodePreset([13, 16, 23, 29]), "gXHuJyCrdi");
    assert.equal(encodePreset([14, 17, 20, 21, 22, 26, 27, 30]), "lPikGMk8DD9KBqhAab");
    assert.equal(encodePreset([1]), "kQKMTK");
    assert.equal(encodePreset([1000, 99999]), "M3nbxy2pu");
    assert.equal(PRESET_ALPHABET, "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789");
    assert.equal(PRESET_MIN_LENGTH, 6);
  });

  test("decode back, keeping order and repeats", () => {
    assert.deepEqual(decodePreset("gXHuJyCrdi"), { version: 1, ids: [13, 16, 23, 29] });
    assert.deepEqual(decodePreset(encodePreset([15, 15, 2])).ids, [15, 15, 2]);
    assert.equal(encodePresetFromNames(["navbar-1", "hero-1", "footer-1"], IDS_0_1_0), "fG9iWndS");
  });

  test("reject codes that aren't canonical, too short, from a newer format or empty", () => {
    for (const code of ["eH6Nla0D", "eH6Nla0", "abcdef", "abc", "eH6Nla0C!", ""]) {
      assert.throws(() => decodePreset(code), /isn't a valid preset code/, code);
    }
    assert.throws(() => decodePreset("58QVZo"), /preset format 2/); // [2, 13]
    assert.throws(() => encodePreset([]), /at least one block/);
    assert.throws(() => encodePreset([0]), /positive integers/);
  });
});

describe("registry ids", () => {
  const raw = readFileSync(path.join(registryRoot, "ids.json"), "utf-8");
  const ids = JSON.parse(raw) as Record<string, number>;

  test("are append-only: every 0.1.0 id keeps its number", () => {
    for (const [name, id] of Object.entries(IDS_0_1_0)) assert.equal(ids[name], id, `${name} must stay ${id}`);
  });

  test("never repeat a name or a number, and run 1..N", () => {
    const keys = [...raw.matchAll(/"([^"]+)"\s*:/g)].map((m) => m[1]);
    assert.equal(new Set(keys).size, keys.length, "a name appears twice in ids.json");
    const values = Object.values(ids).sort((a, b) => a - b);
    assert.deepEqual(
      values,
      values.map((_, i) => i + 1),
    );
  });

  test("the built index carries them", () => {
    const index = JSON.parse(readFileSync(path.join(registryDir, "index.json"), "utf-8")) as {
      name: string;
      id: number;
    }[];
    for (const entry of index) assert.equal(entry.id, ids[entry.name], entry.name);
  });
});

describe("routes and --page values", () => {
  test("accept static routes and reject the rest", () => {
    assert.deepEqual(routeSegments("/"), []);
    assert.deepEqual(routeSegments("/docs/getting-started"), ["docs", "getting-started"]);
    for (const route of ["pricing", "/Pricing", "/blog/:id", "/blog/[id]", "/../x"]) {
      assert.throws(() => routeSegments(route), undefined, route);
    }
  });

  test("routes that start with a number get a valid component name in every React app", async () => {
    const apps: Record<string, [Record<string, string>, Record<string, string>]> = {
      next: [{ next: "16" }, {}],
      "react-router": [{ "@react-router/dev": "7" }, {}],
      tanstack: [{ "@tanstack/react-start": "1" }, { "src/routes/__root.tsx": "" }],
      spa: [{ vite: "7" }, {}],
    };
    for (const [app, [deps, files]] of Object.entries(apps)) {
      const dir = await project(deps, files);
      const { result } = await quiet(() =>
        runPage("/404", encodePreset([40]), dir, { skipInstall: true, content: false }),
      );
      const page = readFileSync(result.writtenFiles.at(-1)!, "utf-8");
      assert.match(page, /function Page404\(/, app);
      assert.doesNotMatch(page, /function \d/, app);
    }
    const dir = await project({ next: "16" });
    await quiet(() => runPage("/2025/recap", encodePreset([4]), dir, { skipInstall: true }));
    assert.match(read(dir, "app/2025/recap/page.tsx"), /function Page2025Recap\(/);
  });

  test("parse route=code pairs and check them before creating anything", () => {
    assert.deepEqual(
      parsePageSpecs([`/=${STARTER_PRESET}`, `/pricing/=${PAGE}`]).map((spec) => spec.route),
      ["/", "/pricing"],
    );
    assert.throws(() => parsePageSpecs([`/${STARTER_PRESET}`]), /route=code/);
    assert.throws(() => parsePageSpecs(["/=nope"]), /valid preset code/);
    assert.throws(() => parsePageSpecs([`/=${PAGE}`, `/=${STARTER_PRESET}`]), /given twice/);
  });
});

describe("init detects the app", () => {
  test("from package.json", async () => {
    const cases: [Record<string, string>, string][] = [
      [{ next: "16" }, "next"],
      [{ astro: "5", "@astrojs/react": "4" }, "astro"],
      [{ "react-router": "8", "@react-router/dev": "8", vite: "8" }, "react-router"],
      [{ "@tanstack/react-start": "1", "@tanstack/react-router": "1", vite: "8" }, "tanstack"],
      [{ "@tanstack/react-router": "1", "@tanstack/router-plugin": "1", vite: "8" }, "tanstack"],
      // TanStack Router without the plugin routes in code: there is no routes folder to write to.
      [{ "@tanstack/react-router": "1", vite: "8" }, "spa"],
      [{ react: "19", vite: "8" }, "spa"],
      [{}, "next"],
    ];
    for (const [deps, app] of cases) {
      const dir = tempDir("tenso-detect-");
      writeFileSync(path.join(dir, "package.json"), JSON.stringify({ dependencies: deps }));
      assert.equal(detectApp(dir), app);
    }
    const dir = await project({ react: "19", vite: "8" });
    const config = loadConfig(dir);
    assert.equal(config.ui, "react");
    assert.equal(config.app, "spa");
    assert.equal(config.tailwind.css, "src/index.css");
  });
});

describe("add page: Next.js", () => {
  test("writes the page with the navbar and footer around <main>", async () => {
    const dir = await project(
      { next: "16", react: "19" },
      { "src/app/layout.tsx": "", "tsconfig.json": `{"compilerOptions":{"paths":{"@/*":["./src/*"]}}}` },
    );
    await quiet(() => runPage("/pricing", PAGE, dir, { skipInstall: true, content: false }));
    const page = read(dir, "src/app/pricing/page.tsx");
    assert.match(page, /import \{ Pricing1 \} from "@\/components\/blocks\/pricing-1";/);
    assert.match(page, /export default function PricingPage\(\)/);
    assert.match(
      page,
      /<Navbar1 \/>\n      <main>\n        <Hero2 \/>\n        <Pricing1 \/>\n      <\/main>\n      <Footer1 \/>/,
    );
    for (const file of ["navbar-1", "hero-2", "pricing-1", "footer-1"]) {
      assert.ok(existsSync(path.join(dir, `src/components/blocks/${file}.tsx`)), file);
    }
  });

  test("writes each block's example content as props, the same values the block shows by default", async () => {
    const dir = await project({ next: "16" });
    await quiet(() => runPage("/", PAGE, dir, { skipInstall: true }));
    const page = read(dir, "app/page.tsx");
    assert.match(
      page,
      /      <main>\n        <Hero2\n          title="Medium length hero headline goes here"\n          description="[^"]+"\n          primaryCta=\{\{ label: "Get started", href: "#" \}\}\n/,
    );
    // Lists break one entry per line when they don't fit in 80 columns.
    assert.match(
      page,
      /        <Pricing1\n[\s\S]*          plans=\{\[\n            \{\n              name: "Basic plan",/,
    );
    // Media, icons and logos hold elements, so they stay the block's defaults.
    assert.doesNotMatch(page, /media=|logo=|featureIcon=/);
    const hero = JSON.parse(readFileSync(path.join(registryDir, "hero-2.json"), "utf-8")) as {
      example: Record<string, unknown>;
    };
    assert.deepEqual(Object.keys(hero.example), ["title", "description", "primaryCta", "secondaryCta"]);
  });

  test("add layout writes a route group layout, and pages added after it render inside it", async () => {
    const dir = await project({ next: "16" }, { "app/layout.tsx": "" });
    const { result: layoutResult } = await quiet(() => runLayout(LAYOUT, dir, { skipInstall: true, content: false }));
    assert.equal(layoutResult.written, true);
    assert.deepEqual(layoutResult.plan.outside, []);
    assert.ok(layoutResult.plan.hints.some((line) => line.includes("app/(site)/")));
    const layout = read(dir, "app/(site)/layout.tsx");
    assert.match(layout, /<Navbar1 \/>\n      <main>\{children\}<\/main>\n      <Footer1 \/>/);
    assert.ok(existsSync(path.join(dir, "components/blocks/navbar-1.tsx")), "the layout's blocks are installed");
    assert.equal(read(dir, "app/layout.tsx"), "", "the root layout is never touched");

    await quiet(() => runPage("/", MAIN, dir, { skipInstall: true, content: false }));
    const home = read(dir, "app/(site)/page.tsx");
    assert.doesNotMatch(home, /Navbar1|Footer1|<main>/);
    assert.match(home, /<Hero2 \/>\n      <Pricing1 \/>/);

    // A page code with its own navbar and footer drops them inside the layout.
    const { result } = await quiet(() =>
      runPage("/about", encodePreset([2, 10, 18]), dir, { skipInstall: true, content: false }),
    );
    assert.equal(result.plan.layout, true);
    assert.deepEqual(result.plan.inLayout, ["navbar-2", "footer-2"]);
    assert.deepEqual(
      result.writtenFiles.map((file) => path.relative(dir, file)),
      ["app/(site)/about/page.tsx"],
    );
    assert.doesNotMatch(read(dir, "app/(site)/about/page.tsx"), /Navbar2|Footer2/);
    assert.match(read(dir, "app/(site)/layout.tsx"), /Navbar1/);
    // The blocks left out aren't installed either, so none sits unused.
    assert.equal(existsSync(path.join(dir, "components/blocks/navbar-2.tsx")), false);
    assert.equal(existsSync(path.join(dir, "components/blocks/footer-2.tsx")), false);

    // A code with only a navbar and a footer has nothing left for a page inside the layout.
    await assert.rejects(() => planPage("/contact", encodePreset([2, 18]), dir), /only holds a navbar and a footer/);
  });

  test("a layout code takes only one navbar and one footer", async () => {
    const dir = await project({ next: "16" });
    await assert.rejects(() => planLayout(PAGE, dir), /only takes a navbar and a footer/);
    await assert.rejects(() => planLayout(encodePreset([1, 2]), dir), /more than one navbar/);
    const plan = await planLayout(encodePreset([17, 1]), dir, { content: false });
    assert.match(plan.file.content, /<Navbar1 \/>[\s\S]*<Footer1 \/>/);
  });

  test("without a layout, the page holds its navbar and footer and says how to share them", async () => {
    const dir = await project({ next: "16" });
    const plan = await planPage("/", PAGE, dir);
    assert.equal(plan.layout, false);
    assert.equal(path.relative(dir, plan.files[0]!.path), "app/page.tsx");
    assert.ok(plan.hints.some((line) => /No shared layout[\s\S]*add layout <code>/.test(line)));
    // A page code with no navbar or footer has nothing a layout would share.
    assert.deepEqual((await planPage("/", encodePreset([4]), dir)).hints, []);
  });

  test("add layout names the pages added before it, which render outside it", async () => {
    const dir = await project({ next: "16" }, { "app/dashboard/page.tsx": "export default function Mine() {}\n" });
    await quiet(() => runPage("/", PAGE, dir, { skipInstall: true }));
    await quiet(() => runPage("/pricing", PAGE, dir, { skipInstall: true }));
    const { output } = await quiet(() => addLayoutCommand(LAYOUT, dir, { skipInstall: true }));
    assert.match(output, /added before the layout and render outside it[^\n]*app\/page\.tsx/);
    assert.match(output, /app\/pricing\/page\.tsx/);
    assert.doesNotMatch(output, /dashboard/, "pages that don't use blocks aren't the CLI's");
    // Adding the route again inside the layout clashes with the old page until it is deleted.
    await assert.rejects(() => planPage("/pricing", PAGE, dir), /app\/pricing\/page\.tsx already answers \/pricing/);
  });

  test("refuses a page outside the group when the group answers the same route", async () => {
    const dir = await project({ next: "16" }, { "app/(site)/pricing/page.tsx": "x" });
    await assert.rejects(() => planPage("/pricing", PAGE, dir), /already answers \/pricing/);
  });

  test("stops on an existing page before installing anything, unless --overwrite", async () => {
    const dir = await project({ next: "16" }, { "app/page.tsx": "mine" });
    const { output } = await quiet(() => presetCommand(PAGE, dir));
    assert.match(output, /navbar-1[\s\S]*hero-2[\s\S]*pricing-1[\s\S]*footer-1/);
    await assert.rejects(planPage("/", PAGE, dir), /app\/page\.tsx already exists\. Replace it with --overwrite/);
    await assert.rejects(
      quiet(() => runPage("/", PAGE, dir, { skipInstall: true })),
      /already exists/,
    );
    assert.equal(read(dir, "app/page.tsx"), "mine");
    assert.equal(existsSync(path.join(dir, "components")), false, "no block is left without a page");

    const plan = await planPage("/", PAGE, dir, { overwrite: true });
    assert.equal(plan.files[0]!.action, "overwrite");
    assert.equal(existsSync(path.join(dir, "components/blocks/hero-2.tsx")), false, "planning writes nothing");
    await quiet(() => runPage("/", PAGE, dir, { skipInstall: true, overwrite: true }));
    assert.match(read(dir, "app/page.tsx"), /HomePage/);
  });

  test("an existing React Router or Astro page stops too, and React Router hints carry the routes.ts import", async () => {
    const rr = await project({ "@react-router/dev": "7" }, { "app/routes/home.tsx": "mine", "app/routes.ts": "" });
    await assert.rejects(
      quiet(() => addPageCommand("/", MAIN, rr, { skipInstall: true })),
      /home\.tsx already exists/,
    );
    assert.equal(existsSync(path.join(rr, "app/components")), false);
    const { output } = await quiet(() => addPageCommand("/pricing", MAIN, rr, { skipInstall: true }));
    assert.match(
      output,
      /import \{ type RouteConfig, index, layout, route \} from "@react-router\/dev\/routes";\n {2}route\("pricing"/,
    );

    const astro = await project({ astro: "5" }, { "src/pages/index.astro": "mine" });
    await assert.rejects(
      quiet(() => addPageCommand("/", MAIN, astro, { skipInstall: true })),
      /index\.astro already exists/,
    );
    assert.equal(read(astro, "src/pages/index.astro"), "mine");
  });

  test("preset suggests add layout for a code of only a navbar and a footer", async () => {
    const dir = await project({ next: "16" });
    assert.match((await quiet(() => presetCommand(LAYOUT, dir))).output, /Add it as the shared layout: .*add layout /);
    assert.match((await quiet(() => presetCommand(MAIN, dir))).output, /Add it as a page: .*add page \/<route> /);
  });

  test("prints the header before installing, and one line for the components already there", async () => {
    const dir = await project({ next: "16" });
    await quiet(() => runPage("/", MAIN, dir, { skipInstall: true }));
    const { output } = await quiet(() => addPageCommand("/pricing", MAIN, dir, { skipInstall: true }));
    assert.match(output, /^Preset /);
    assert.match(output, /- Kept \d+ already in the project: hero-2, /);
    assert.doesNotMatch(output, /already exists, kept it/);
  });

  test("--overwrite replaces only the page or only the layout, and keeps the components you edited", async () => {
    const dir = await project({ next: "16" });
    await quiet(() => runLayout(LAYOUT, dir, { skipInstall: true }));
    await quiet(() => runPage("/", MAIN, dir, { skipInstall: true }));
    const button = path.join(dir, "components/ui/button.tsx");
    writeFileSync(button, read(dir, "components/ui/button.tsx") + "// mine\n");
    writeFileSync(path.join(dir, "app/(site)/page.tsx"), "old page");
    const layout = read(dir, "app/(site)/layout.tsx");

    const page = await quiet(() => addPageCommand("/", MAIN, dir, { skipInstall: true, overwrite: true }));
    assert.match(read(dir, "app/(site)/page.tsx"), /HomePage/);
    assert.equal(read(dir, "app/(site)/layout.tsx"), layout, "a page never touches the layout");
    assert.match(read(dir, "components/ui/button.tsx"), /\/\/ mine\n$/);
    assert.match(page.output, /only replaces the page; your components were kept/);

    writeFileSync(path.join(dir, "app/(site)/page.tsx"), "my page");
    await quiet(() => addLayoutCommand(encodePreset([2, 18]), dir, { skipInstall: true, overwrite: true }));
    assert.match(read(dir, "app/(site)/layout.tsx"), /Navbar2[\s\S]*Footer2/);
    assert.equal(read(dir, "app/(site)/page.tsx"), "my page", "changing the layout never touches a page");
  });

  test("add layout without --overwrite keeps the layout and doesn't install its navbar and footer", async () => {
    const dir = await project({ next: "16" });
    await quiet(() => runLayout(LAYOUT, dir, { skipInstall: true }));
    const layout = read(dir, "app/(site)/layout.tsx");

    const { output } = await quiet(() => addLayoutCommand(encodePreset([2, 18]), dir, { skipInstall: true }));
    assert.equal(read(dir, "app/(site)/layout.tsx"), layout);
    assert.equal(existsSync(path.join(dir, "components/blocks/navbar-2.tsx")), false);
    assert.equal(existsSync(path.join(dir, "components/blocks/footer-2.tsx")), false);
    assert.match(output, /already exists, kept it and installed nothing \(use --overwrite/);

    const json = await quiet(() => addLayoutCommand(encodePreset([2, 18]), dir, { dryRun: true, json: true }));
    const plan = JSON.parse(json.output);
    assert.equal(plan.file.action, "keep");
    assert.deepEqual(plan.items, []);
  });

  test("--dry-run marks the components already in the project as kept", async () => {
    const dir = await project({ next: "16" });
    await quiet(() => runPage("/", MAIN, dir, { skipInstall: true }));
    const { output } = await quiet(() => addPageCommand("/about", MAIN, dir, { dryRun: true, overwrite: true }));
    assert.match(output, /hero-2 → components\/blocks\/hero-2\.tsx \(exists, kept\)/);
    const json = await quiet(() => addPageCommand("/about", MAIN, dir, { dryRun: true, json: true }));
    const plan = JSON.parse(json.output);
    assert.deepEqual(plan.items.find((item: { name: string }) => item.name === "hero-2").existing, [
      "components/blocks/hero-2.tsx",
    ]);
  });
});

describe("add page: React Router", () => {
  test("writes a route module and prints the routes.ts line, never editing it", async () => {
    const routes = `import { type RouteConfig, index } from "@react-router/dev/routes";\n\nexport default [index("routes/home.tsx")] satisfies RouteConfig;\n`;
    const dir = await project(
      { "react-router": "8", "@react-router/dev": "8" },
      {
        "app/routes.ts": routes,
        "app/root.tsx": "",
        "tsconfig.json": `{"compilerOptions":{"paths":{"~/*":["./app/*"]}}}`,
      },
    );
    assert.equal(loadConfig(dir).aliases.blocks, "~/components/blocks");
    assert.equal(loadConfig(dir).tailwind.css, "app/app.css");
    const { result: layout } = await quiet(() => runLayout(LAYOUT, dir, { skipInstall: true }));
    assert.ok(layout.plan.hints.some((line) => line.includes(`layout("layouts/site-layout.tsx", [`)));
    const { result } = await quiet(() => runPage("/pricing", MAIN, dir, { skipInstall: true }));
    assert.match(read(dir, "app/routes/pricing.tsx"), /from "~\/components\/blocks\/hero-2"/);
    assert.match(
      read(dir, "app/routes/pricing.tsx"),
      /export function meta\(\) \{\n  return \[\{ title: "Pricing" \}\];\n\}/,
    );
    assert.match(
      read(dir, "app/layouts/site-layout.tsx"),
      /import \{ Outlet \} from "react-router";[\s\S]*<main><Outlet \/><\/main>/,
    );
    assert.ok(existsSync(path.join(dir, "app/components/blocks/hero-2.tsx")));
    assert.ok(result.plan.hints.some((line) => line.includes(`layout("layouts/site-layout.tsx", [`)));
    assert.ok(result.plan.hints.some((line) => line.includes(`route("pricing", "routes/pricing.tsx")`)));
    assert.equal(read(dir, "app/routes.ts"), routes);
  });
});

describe("add page: TanStack", () => {
  const tanstack = () =>
    project(
      { "@tanstack/react-start": "1", "@tanstack/react-router": "1", react: "19", vite: "8" },
      {
        "src/routes/__root.tsx": "",
        "src/styles.css": `@import "tailwindcss";\n`,
        "tsconfig.json": `{"compilerOptions":{"paths":{"#/*":["./src/*"],"@/*":["./src/*"]}}}`,
      },
    );

  test("writes a file route with its own navbar and footer when there is no layout", async () => {
    const dir = await tanstack();
    assert.equal(loadConfig(dir).app, "tanstack");
    assert.equal(loadConfig(dir).tailwind.css, "src/styles.css");
    const { result } = await quiet(() => runPage("/docs/intro", PAGE, dir, { skipInstall: true, content: false }));
    const page = read(dir, "src/routes/docs/intro/index.tsx");
    assert.match(page, /^import \{ createFileRoute \} from "@tanstack\/react-router";/);
    assert.match(
      page,
      /export const Route = createFileRoute\("\/docs\/intro\/"\)\(\{\n  head: \(\) => \(\{ meta: \[\{ title: "Intro" \}\] \}\),\n  component: DocsIntroPage,\n\}\);/,
    );
    assert.match(page, /\nfunction DocsIntroPage\(\) \{/, "the component isn't exported: the route reads it");
    assert.match(page, /<Navbar1 \/>\n      <main>/);
    assert.ok(result.plan.hints.some((line) => line.includes("routeTree.gen.ts")));
  });

  test("add layout writes a pathless layout route, and pages after it go inside it", async () => {
    const dir = await tanstack();
    await quiet(() => runPage("/pricing", PAGE, dir, { skipInstall: true }));
    const { result: layout } = await quiet(() => runLayout(LAYOUT, dir, { skipInstall: true, content: false }));
    const layoutFile = read(dir, "src/routes/_site.tsx");
    assert.match(layoutFile, /import \{ Outlet, createFileRoute \} from "@tanstack\/react-router";/);
    assert.match(layoutFile, /export const Route = createFileRoute\("\/_site"\)\(\{ component: SiteLayout \}\);/);
    assert.match(layoutFile, /<Navbar1 \/>\n      <main><Outlet \/><\/main>\n      <Footer1 \/>/);
    assert.deepEqual(
      layout.plan.outside.map((file) => path.relative(dir, file)),
      ["src/routes/pricing/index.tsx"],
      "the layout route itself isn't a page outside the layout",
    );

    await quiet(() => runPage("/", MAIN, dir, { skipInstall: true, content: false }));
    const home = read(dir, "src/routes/_site/index.tsx");
    assert.match(home, /createFileRoute\("\/_site\/"\)/);
    assert.doesNotMatch(home, /<main>/);
    await quiet(() => runPage("/about", MAIN, dir, { skipInstall: true }));
    assert.match(read(dir, "src/routes/_site/about/index.tsx"), /createFileRoute\("\/_site\/about\/"\)/);

    // The page added before the layout answers the same URL as one inside it.
    await assert.rejects(
      () => planPage("/pricing", PAGE, dir),
      /src\/routes\/pricing\/index\.tsx already answers \/pricing/,
    );
  });

  test("a page never becomes the parent of the pages under its route", async () => {
    const dir = await tanstack();
    await quiet(() => runLayout(LAYOUT, dir, { skipInstall: true }));
    // Both orders: the parent's URL first, and last.
    for (const route of ["/shop", "/shop/product", "/docs/intro", "/docs"]) {
      await quiet(() => runPage(route, MAIN, dir, { skipInstall: true }));
      assert.ok(read(dir, `src/routes/_site${route}/index.tsx`).includes(`createFileRoute("/_site${route}/")`));
      assert.ok(!existsSync(path.join(dir, `src/routes/_site${route}.tsx`)), `${route} isn't a parent route`);
    }
  });

  test("a page in the shop.tsx form is a conflict, and a hint for the pages under it", async () => {
    const dir = await tanstack();
    const flat = path.join(dir, "src/routes/shop.tsx");
    writeFileSync(flat, `export const Route = createFileRoute("/shop")({ component: Shop });`);
    await assert.rejects(() => planPage("/shop", MAIN, dir), /src\/routes\/shop\.tsx already answers \/shop/);
    const hint = "src/routes/shop.tsx has no <Outlet />, so it would show instead of /shop/product.";
    const hints = async () => (await planPage("/shop/product", MAIN, dir)).hints;
    assert.ok((await hints()).some((line) => line.startsWith(hint)));

    // A parent that renders its child routes is fine as it is.
    writeFileSync(flat, `export const Route = createFileRoute("/shop")({ component: () => <Outlet /> });`);
    assert.ok(!(await hints()).some((line) => line.includes("<Outlet />")));
    assert.equal((await planPage("/shop", MAIN, dir, { dryRun: true })).blocked, null);
  });

  test("names the routes folder when it isn't there", async () => {
    const dir = await project({ "@tanstack/react-start": "1", vite: "8" });
    await assert.rejects(() => planPage("/", PAGE, dir), /src\/routes doesn't exist/);
  });
});

describe("add page: Astro", () => {
  test("pages and layouts with their own head get the theme script when the project has it", async () => {
    const dir = await project({ astro: "5", "@astrojs/react": "4", react: "19" });
    const importLine = 'import { ThemeScript } from "@/lib/theme-script";';
    await quiet(() => addPageCommand("/before", MAIN, dir, { skipInstall: true }));
    assert.doesNotMatch(read(dir, "src/pages/before.astro"), /ThemeScript/);

    await quiet(() => addCommand(["theme-script"], dir, { skipInstall: true }));
    await quiet(() => addPageCommand("/alone", MAIN, dir, { skipInstall: true }));
    await quiet(() => addLayoutCommand(STARTER_LAYOUT, dir, { skipInstall: true }));
    await quiet(() => addPageCommand("/inside", MAIN, dir, { skipInstall: true }));
    for (const file of ["src/pages/alone.astro", "src/layouts/SiteLayout.astro"]) {
      assert.ok(read(dir, file).includes(importLine), file);
      assert.match(read(dir, file), /<head>\n {4}<ThemeScript \/>\n/);
    }
    assert.doesNotMatch(read(dir, "src/pages/inside.astro"), /ThemeScript/, "the layout already has it");
  });

  test("writes .astro pages that hydrate interactive blocks and import the global CSS", async () => {
    const dir = await project({ astro: "5", "@astrojs/react": "4", react: "19" });
    await quiet(() => runPage("/", PAGE, dir, { skipInstall: true }));
    const page = read(dir, "src/pages/index.astro");
    assert.match(page, /import "\.\.\/styles\/global\.css";/);
    assert.match(page, /<Navbar1\n\s+client:load\n\s+logoHref="\/"/, "navbar-1 uses Dialog, which needs the browser");
    assert.match(page, /<Hero2\n\s+title=/);

    const { result: layout } = await quiet(() => runLayout(LAYOUT, dir, { skipInstall: true }));
    assert.deepEqual(
      layout.plan.outside.map((file) => path.relative(dir, file)),
      ["src/pages/index.astro"],
    );
    await quiet(() => runPage("/docs/intro", MAIN, dir, { skipInstall: true }));
    assert.match(
      read(dir, "src/pages/docs/intro.astro"),
      /import SiteLayout from "\.\.\/\.\.\/layouts\/SiteLayout\.astro";[\s\S]*<SiteLayout title="Intro">/,
    );
    const layoutFile = read(dir, "src/layouts/SiteLayout.astro");
    assert.match(layoutFile, /import "\.\.\/styles\/global\.css";/);
    assert.match(layoutFile, /<slot \/>/);
    assert.match(layoutFile, /<Navbar1\n\s+client:load/, "the layout hydrates interactive blocks too");
  });
});

describe("add page: native Astro", () => {
  test("installs .astro files and writes pages with default imports and no client directives", async () => {
    const dir = await project({ astro: "7", tailwindcss: "4" });
    assert.equal(loadConfig(dir).ui, "astro");
    await quiet(() => addCommand(["theme-script"], dir, { skipInstall: true }));
    await quiet(() => runLayout(LAYOUT, dir, { skipInstall: true }));
    await quiet(() => runPage("/", MAIN, dir, { skipInstall: true }));

    const layout = read(dir, "src/layouts/SiteLayout.astro");
    assert.match(layout, /^import Navbar1 from "@\/components\/blocks\/navbar-1\.astro";$/m);
    assert.match(layout, /^import ThemeScript from "@\/lib\/theme-script\.astro";$/m);
    assert.match(layout, /<Navbar1\n\s+logoHref="\/"/);
    assert.doesNotMatch(layout + read(dir, "src/pages/index.astro"), /client:|import \{/);

    assert.match(read(dir, "components/blocks/navbar-1.astro"), /from "@\/components\/ui\/dialog";/);
    assert.ok(existsSync(path.join(dir, "components/ui/dialog/index.ts")));
    assert.ok(!existsSync(path.join(dir, "components/ui/dialog.tsx")));
  });
});

describe("add page: single-page app", () => {
  test("writes a page component and says how to render it", async () => {
    const dir = await project(
      { react: "19", vite: "8" },
      { "tsconfig.json": `{"compilerOptions":{"paths":{"@/*":["./src/*"]}}}` },
    );
    await quiet(() => runLayout(LAYOUT, dir, { skipInstall: true }));
    const { result } = await quiet(() => runPage("/", MAIN, dir, { skipInstall: true }));
    assert.match(read(dir, "src/pages/home.tsx"), /export default function HomePage/);
    assert.match(read(dir, "src/components/site-layout.tsx"), /export default function SiteLayout\(\{ children \}/);
    assert.ok(result.plan.hints.includes(`  import HomePage from "@/pages/home";`));
  });
});

describe("presets against a changed registry", () => {
  test("Pro blocks are locked and left out, retired ids are named, primitives are skipped", async () => {
    const registry = tempDir("tenso-registry-");
    cpSync(registryDir, registry, { recursive: true });
    const index = JSON.parse(readFileSync(path.join(registry, "index.json"), "utf-8")) as {
      name: string;
      pro: boolean;
    }[];
    const patched = index
      .filter((entry) => entry.name !== "hero-3")
      .map((entry) => (entry.name === "pricing-1" ? { ...entry, pro: true } : entry));
    writeFileSync(path.join(registry, "index.json"), JSON.stringify(patched));
    const dir = await project({ next: "16" }, {}, registry);
    const code = encodePreset([1, 5, 11, 17, 999]); // navbar-1, hero-3 (retired), pricing-1 (Pro), footer-1, unknown

    const preset = await resolvePreset(code, loadConfig(dir));
    assert.deepEqual(preset.retired, [
      { id: 5, name: "hero-3" },
      { id: 999, name: undefined },
    ]);

    const { result } = await quiet(() => runPage("/", code, dir, { skipInstall: true }));
    assert.deepEqual(
      result.plan.locked.map((entry) => entry.name),
      ["pricing-1"],
    );
    const page = read(dir, "app/page.tsx");
    assert.doesNotMatch(page, /Pricing1/);
    assert.match(page, /Navbar1[\s\S]*Footer1/);
    assert.equal(existsSync(path.join(dir, "components/blocks/pricing-1.tsx")), false);
  });

  test("a project whose ui isn't supported yet fails clearly", async () => {
    const dir = await project({ next: "16" });
    saveConfig(dir, { ...loadConfig(dir), ui: "vue" });
    await assert.rejects(
      () => quiet(() => addCommand(["hero-1"], dir, { skipInstall: true })),
      /only installs react, astro components/,
    );
  });
});

describe("add page: dry run and notes", () => {
  test("a dry run on an existing page or route reports what would stop the page instead of failing", async () => {
    const dir = await project({ next: "16" }, { "app/page.tsx": "export default function Page() {}\n" });
    const { output } = await quiet(() => addPageCommand("/", MAIN, dir, { dryRun: true, skipInstall: true }));
    assert.match(output, /\[dry-run\] No files were written/);
    assert.match(output, /Without --dry-run this stops before installing anything: app\/page\.tsx already exists/);
    const plan = await planPage("/", MAIN, dir, { dryRun: true });
    assert.match(plan.blocked ?? "", /already exists/);
    await assert.rejects(planPage("/", MAIN, dir), /app\/page\.tsx already exists/);

    await quiet(() => runLayout(LAYOUT, dir, { skipInstall: true }));
    const conflict = await planPage("/", MAIN, dir, { dryRun: true });
    assert.match(conflict.blocked ?? "", /app\/page\.tsx already answers \//);
    assert.equal(existsSync(path.join(dir, "components/blocks/hero-2.tsx")), false, "nothing installed");
  });

  test("names the navbar and footer left out of a page inside the layout, even when create hides the route hints", async () => {
    const dir = await project({ next: "16" });
    await quiet(() => runLayout(LAYOUT, dir, { skipInstall: true }));
    const { output } = await quiet(() => addPageCommand("/pricing", PAGE, dir, { skipInstall: true, noHints: true }));
    assert.match(output, /navbar-1, footer-1 left out of the page/);
  });
});
