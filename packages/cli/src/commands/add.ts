import path from "node:path";
import { pc } from "../colors.js";
import prompts from "prompts";
import type { TensoConfig } from "@tenso-ui/core";
import { loadConfig } from "../config.js";
import { installPlanDependencies, planAdd, writePlan } from "../operations/add.js";
import { fetchRegistryIndex } from "../registry-client.js";
import { tensoCommand } from "../invocation.js";
import { addCommandLine } from "../package-manager.js";

async function pickItems(config: TensoConfig, yes?: boolean): Promise<string[]> {
  if (yes || !process.stdin.isTTY) {
    throw new Error(
      `Specify at least one item, e.g. ${tensoCommand("add button hero-1")}. Run "${tensoCommand("list")}" to see them all.`,
    );
  }
  const index = await fetchRegistryIndex(config);
  const { selected } = await prompts({
    type: "multiselect",
    name: "selected",
    message: "Which items do you want to add?",
    choices: index
      .filter((entry) => entry.type !== "registry:lib")
      .map((entry) => ({ title: entry.name, description: entry.description, value: entry.name })),
    instructions: false,
    hint: "space to select, enter to confirm",
  });
  return selected ?? [];
}

export async function addCommand(
  names: string[],
  cwd: string,
  opts: { dryRun?: boolean; overwrite?: boolean; skipInstall?: boolean; yes?: boolean } = {},
) {
  const config = loadConfig(cwd);

  if (names.length === 0) names = await pickItems(config, opts.yes);
  if (names.length === 0) {
    console.log(pc.dim("Nothing selected."));
    return;
  }

  console.log(pc.dim(`Resolving ${names.join(", ")}...`));
  const plan = await planAdd(names, cwd);

  for (const l of plan.locked) {
    console.log(pc.yellow(`🔒 ${l.message}`));
  }

  if (plan.items.length === 0) {
    return;
  }

  if (plan.addedDependencies.length > 0) {
    console.log(pc.dim(`  + dependencies: ${plan.addedDependencies.join(", ")}`));
  }

  const npmDeps = plan.npmDependencies;
  const printHints = () => {
    for (const hint of plan.hints) console.log(pc.yellow(`\n⚠ ${hint}`));
  };

  if (opts.dryRun) {
    console.log(pc.yellow("\n[dry-run] No files were written.\n"));
    for (const item of plan.items) {
      console.log(pc.bold(item.name));
      for (const file of item.files) {
        const target = plan.targetPaths.get(file.target)!;
        const note = plan.existing.has(target)
          ? opts.overwrite && plan.requested.includes(item.name)
            ? " (exists, would be replaced)"
            : " (exists, kept)"
          : "";
        console.log(`  ${pc.dim("→")} ${path.relative(cwd, target)}${pc.dim(note)}`);
      }
    }
    if (npmDeps.length > 0) {
      console.log(pc.dim(`\nRequired npm dependencies: ${npmDeps.join(", ")}`));
    }
    printHints();
    return;
  }

  // Paths relative to the project, like `add page`: shorter, and no home folder in logs.
  const rel = (file: string) => path.relative(cwd, file);
  const written = writePlan(plan, { overwrite: opts.overwrite });
  for (const item of written) {
    for (const file of item.writtenFiles) {
      console.log(pc.green(`✓ ${pc.dim(item.name + " →")} ${rel(file)}`));
    }
    for (const file of item.skippedFiles) {
      const hint = plan.requested.includes(item.name)
        ? "use --overwrite"
        : `kept it (${tensoCommand(`add ${item.name} --overwrite`)} replaces it)`;
      console.log(pc.yellow(`- ${pc.dim(item.name + " →")} ${rel(file)} already exists, ${hint}`));
    }
  }

  if (npmDeps.length > 0) {
    if (opts.skipInstall) {
      const command = addCommandLine(plan.installCwd, npmDeps);
      if (command)
        console.log(pc.yellow(`\n⚠ npm dependencies not installed (--skip-install). Install them: ${command}`));
    } else {
      const where = path.relative(cwd, plan.installCwd);
      console.log(pc.dim(`\nInstalling npm dependencies${where ? ` in ${where}` : ""}: ${npmDeps.join(", ")}`));
      const result = installPlanDependencies(plan);
      if (!result.error) {
        if (result.installed.length > 0) {
          console.log(pc.green(`✓ Installed: ${result.installed.join(", ")}`));
        }
        if (result.alreadyInstalled.length > 0) {
          console.log(pc.dim(`- Already installed: ${result.alreadyInstalled.join(", ")}`));
        }
      } else {
        console.log(pc.red(`✗ Couldn't install automatically (${result.error}).`));
        console.log(
          pc.dim(`  Install them manually: ${addCommandLine(plan.installCwd, npmDeps) ?? npmDeps.join(" ")}`),
        );
      }
    }
  }

  // Count what was written: an item whose files were all kept added nothing.
  const count = written.filter((item) => item.writtenFiles.length > 0).length;
  if (count === 0) {
    console.log(
      pc.yellow(`\n- Nothing written: every item is already in the project (--overwrite replaces the ones you name).`),
    );
  } else {
    console.log(pc.green(`\n✓ Done (${count} item${count > 1 ? "s" : ""})`));
  }
  printHints();
}
