import path from "node:path";
import { pc } from "../colors.js";
import { loadConfigOrDefault } from "../config.js";
import type { NpmInstallResult, WrittenItem } from "../operations/add.js";
import {
  applyLayout,
  applyPage,
  describeRetired,
  planLayout,
  planPage,
  resolvePreset,
  runLayout,
  runPage,
  type LayoutPlan,
  type PagePlan,
  type ResolvedPreset,
} from "../operations/page.js";
import { tensoCommand } from "../invocation.js";
import { addCommandLine } from "../package-manager.js";

export interface AddPageOptions {
  dryRun?: boolean;
  overwrite?: boolean;
  skipInstall?: boolean;
  /** Write each block's example content as props. Defaults to true (--no-content turns it off). */
  content?: boolean;
  json?: boolean;
  /** Skip the "add this route" hints, when the caller wires the routes itself (create). */
  noHints?: boolean;
}

/** Warnings shared by `tenso preset` and `tenso add page`. */
export function printPresetNotes(preset: ResolvedPreset) {
  for (const entry of preset.retired) console.log(pc.yellow(`⚠ ${describeRetired(entry)}, skipping it`));
}

function rel(cwd: string, file: string) {
  return path.relative(cwd, file).split(path.sep).join("/");
}

function printPlanHeader(plan: PagePlan) {
  const names = plan.preset.blocks.map((block) => block.name + (block.pro ? pc.yellow(" (Pro)") : ""));
  console.log(pc.dim(`Preset ${plan.preset.code} → ${plan.route} (${plan.app}): `) + names.join(", "));
  printPresetNotes(plan.preset);
  for (const entry of plan.locked) console.log(pc.yellow(`🔒 ${entry.message}`));
}

/** What happened to the page's blocks: shown even when the caller wires the routes itself (create). */
function printPageNotes(plan: PagePlan) {
  if (plan.inLayout.length > 0) {
    console.log(
      pc.dim(`  ${plan.inLayout.join(", ")} left out of the page: the layout has its own navbar and footer.`),
    );
  }
}

function printHints(plan: PagePlan) {
  if (plan.hints.length > 0) console.log(`\n${plan.hints.join("\n")}`);
}

/**
 * `tenso add page <route> <code>`: installs a preset's blocks and writes the
 * page that uses them, inside the shared layout when the project has one.
 */
export async function addPageCommand(route: string, code: string, cwd: string, opts: AddPageOptions = {}) {
  if (opts.dryRun) {
    const plan = await planPage(route, code, cwd, opts);
    if (opts.json) {
      console.log(JSON.stringify(pagePlanJson(plan), null, 2));
      return;
    }
    printPlanHeader(plan);
    printDryRun(cwd, plan.add, plan.files);
    if (plan.blocked)
      console.log(pc.yellow(`\n⚠ Without --dry-run this stops before installing anything: ${plan.blocked}`));
    printPageNotes(plan);
    printHints(plan);
    return;
  }

  const plan = await planPage(route, code, cwd, opts);
  if (opts.json) {
    console.log(JSON.stringify(pageResultJson(applyPage(plan, { ...opts, quiet: true })), null, 2));
    return;
  }

  // The header goes first, so the package manager's output lands under it.
  printPlanHeader(plan);
  const result = applyPage(plan, opts);
  printItems(cwd, result.items);
  for (const file of result.writtenFiles) console.log(pc.green(`✓ Wrote ${rel(cwd, file)}`));
  printKeptComponents(opts, result.items, "page");
  printNpm(cwd, result.npm);
  printPageNotes(plan);
  if (!opts.noHints) printHints(plan);
}

function printDryRun(cwd: string, add: PagePlan["add"], files: PagePlan["files"]) {
  console.log(pc.yellow("\n[dry-run] No files were written.\n"));
  for (const item of add?.items ?? []) {
    for (const file of item.files) {
      const target = add!.targetPaths.get(file.target)!;
      // Components already in the project are kept even with --overwrite: it only replaces the page or layout.
      const note = add!.existing.has(target) ? pc.dim(" (exists, kept)") : "";
      console.log(`  ${pc.dim(`${item.name} →`)} ${rel(cwd, target)}${note}`);
    }
  }
  for (const file of files)
    console.log(`  ${pc.dim(`${file.kind} →`)} ${rel(cwd, file.path)} ${pc.dim(`(${file.action})`)}`);
  if (add && add.npmDependencies.length > 0) {
    console.log(pc.dim(`\nRequired npm dependencies: ${add.npmDependencies.join(", ")}`));
  }
}

function printItems(cwd: string, items: WrittenItem[]) {
  for (const item of items) {
    for (const file of item.writtenFiles) console.log(pc.green(`✓ ${pc.dim(item.name + " →")} ${rel(cwd, file)}`));
  }
  // One line for the components already in the project: listing each one buries the files that were written.
  const kept = items.filter((item) => item.skippedFiles.length > 0).map((item) => item.name);
  if (kept.length > 0) console.log(pc.dim(`- Kept ${kept.length} already in the project: ${kept.join(", ")}`));
}

function printKeptComponents(opts: { overwrite?: boolean }, items: WrittenItem[], what: "page" | "layout") {
  if (opts.overwrite && items.some((item) => item.skippedFiles.length > 0)) {
    console.log(
      pc.dim(
        `  --overwrite only replaces the ${what}; your components were kept. "${tensoCommand("diff")}" shows which ones differ from the registry, and "${tensoCommand("add <name> --overwrite")}" takes its version.`,
      ),
    );
  }
}

function printNpm(cwd: string, npm: NpmInstallResult) {
  if (npm.installed.length > 0) console.log(pc.green(`✓ Installed: ${npm.installed.join(", ")}`));
  const command = addCommandLine(cwd, npm.required);
  if (npm.skipped && command) {
    console.log(pc.yellow(`⚠ npm dependencies not installed (--skip-install). Install them: ${command}`));
  }
  if (npm.error) {
    console.log(pc.red(`✗ Couldn't install automatically (${npm.error}).`));
    console.log(pc.dim(`  Install them manually: ${command ?? npm.required.join(" ")}`));
  }
}

export interface AddLayoutOptions {
  dryRun?: boolean;
  overwrite?: boolean;
  skipInstall?: boolean;
  /** Write the navbar's and footer's example content as props. Defaults to true (--no-content turns it off). */
  content?: boolean;
  json?: boolean;
  /** Skip the "wrap your routes" hints, when the caller wires the routes itself (create). */
  noHints?: boolean;
}

function printLayoutHeader(plan: LayoutPlan) {
  console.log(
    pc.dim(`Layout ${plan.preset.code} (${plan.app}): `) + plan.preset.blocks.map((block) => block.name).join(", "),
  );
  printPresetNotes(plan.preset);
  for (const entry of plan.locked) console.log(pc.yellow(`🔒 ${entry.message}`));
}

function printLayoutNotes(plan: LayoutPlan, opts: AddLayoutOptions) {
  if (plan.outside.length > 0) {
    console.log(
      pc.yellow(
        `⚠ These pages were added before the layout and render outside it: ${plan.outside.map((file) => rel(plan.cwd, file)).join(", ")}. Delete them and add them again to put them inside it.`,
      ),
    );
  }
  if (!opts.noHints && plan.hints.length > 0) console.log(`\n${plan.hints.join("\n")}`);
}

/**
 * `tenso add layout <code>`: installs a layout code's navbar and footer and
 * writes the shared layout file. Pages added after it render inside it.
 */
export async function addLayoutCommand(code: string, cwd: string, opts: AddLayoutOptions = {}) {
  if (opts.dryRun) {
    const plan = await planLayout(code, cwd, opts);
    if (opts.json) {
      console.log(JSON.stringify({ dryRun: true, ...layoutPlanJson(plan) }, null, 2));
      return;
    }
    printLayoutHeader(plan);
    printDryRun(cwd, plan.add, [plan.file]);
    printLayoutNotes(plan, opts);
    return;
  }

  const plan = await planLayout(code, cwd, opts);
  if (opts.json) {
    console.log(JSON.stringify(layoutResultJson(applyLayout(plan, { ...opts, quiet: true })), null, 2));
    return;
  }
  printLayoutHeader(plan);
  const result = applyLayout(plan, opts);
  printItems(cwd, result.items);
  if (result.written) console.log(pc.green(`✓ Wrote ${rel(cwd, plan.file.path)}`));
  else {
    console.log(
      pc.yellow(
        `- ${rel(cwd, plan.file.path)} already exists, kept it and installed nothing (use --overwrite to replace it)`,
      ),
    );
  }
  printKeptComponents(opts, result.items, "layout");
  printNpm(cwd, result.npm);
  printLayoutNotes(plan, opts);
}

function itemsJson(cwd: string, add: PagePlan["add"]) {
  return (add?.items ?? []).map((item) => ({
    name: item.name,
    files: item.files.map((file) => rel(cwd, add!.targetPaths.get(file.target)!)),
    existing: item.files
      .map((file) => add!.targetPaths.get(file.target)!)
      .filter((target) => add!.existing.has(target))
      .map((target) => rel(cwd, target)),
  }));
}

function writtenItemsJson(cwd: string, items: WrittenItem[]) {
  return items.map((item) => ({
    name: item.name,
    written: item.writtenFiles.map((file) => rel(cwd, file)),
    skipped: item.skippedFiles.map((file) => rel(cwd, file)),
  }));
}

export function layoutPlanJson(plan: LayoutPlan) {
  const cwd = plan.cwd;
  return {
    app: plan.app,
    preset: plan.preset,
    items: itemsJson(cwd, plan.add),
    file: { path: rel(cwd, plan.file.path), action: plan.file.action },
    locked: plan.locked,
    outside: plan.outside.map((file) => rel(cwd, file)),
    npmDependencies: plan.add?.npmDependencies ?? [],
    hints: plan.hints,
  };
}

export function layoutResultJson(result: Awaited<ReturnType<typeof runLayout>>) {
  const { plan } = result;
  const cwd = plan.cwd;
  return {
    app: plan.app,
    preset: plan.preset,
    items: writtenItemsJson(cwd, result.items),
    file: rel(cwd, plan.file.path),
    written: result.written,
    locked: plan.locked,
    outside: plan.outside.map((file) => rel(cwd, file)),
    npm: result.npm,
    hints: plan.hints,
  };
}

export function pagePlanJson(plan: PagePlan) {
  const cwd = plan.cwd;
  return {
    route: plan.route,
    app: plan.app,
    layout: plan.layout,
    preset: plan.preset,
    items: itemsJson(cwd, plan.add),
    files: plan.files.map((file) => ({ kind: file.kind, path: rel(cwd, file.path), action: file.action })),
    locked: plan.locked,
    inLayout: plan.inLayout,
    npmDependencies: plan.add?.npmDependencies ?? [],
    hints: plan.hints,
    blocked: plan.blocked,
  };
}

export function pageResultJson(result: Awaited<ReturnType<typeof runPage>>) {
  const { plan } = result;
  const cwd = plan.cwd;
  return {
    route: plan.route,
    app: plan.app,
    layout: plan.layout,
    preset: plan.preset,
    items: writtenItemsJson(cwd, result.items),
    written: result.writtenFiles.map((file) => rel(cwd, file)),
    locked: plan.locked,
    inLayout: plan.inLayout,
    npm: result.npm,
    hints: plan.hints,
  };
}

/** `tenso preset <code>`: shows what a preset holds without installing anything. */
export async function presetCommand(code: string, cwd: string, opts: { json?: boolean } = {}) {
  const config = loadConfigOrDefault(cwd);
  const preset = await resolvePreset(code, config);
  if (opts.json) {
    console.log(JSON.stringify(preset, null, 2));
    return;
  }
  console.log(
    pc.bold(`\nPreset ${preset.code}`) +
      pc.dim(`  format ${preset.version}, ${preset.blocks.length} ${preset.blocks.length === 1 ? "block" : "blocks"}`),
  );
  const width = Math.max(0, ...preset.blocks.map((block) => block.name.length));
  preset.blocks.forEach((block, i) => {
    const pro = block.pro ? pc.yellow(" Pro") : "";
    console.log(
      `  ${String(i + 1).padStart(2)}. ${block.name.padEnd(width)}  ${pc.dim(`#${block.id} ${block.title ?? ""}`)}${pro}`,
    );
  });
  printPresetNotes(preset);
  // Layout and page codes look alike: a code of only navbars and footers is a layout from /builder.
  const isLayout =
    preset.blocks.length > 0 &&
    preset.blocks.every((block) => block.category === "navbar" || block.category === "footer");
  console.log(
    pc.dim(
      isLayout
        ? `\nAdd it as the shared layout: ${tensoCommand(`add layout ${preset.code}`)}`
        : `\nAdd it as a page: ${tensoCommand(`add page /<route> ${preset.code}`)}`,
    ),
  );
}
