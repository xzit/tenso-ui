import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, test } from "node:test";

const repo = new URL("../../../", import.meta.url);
const skillDir = new URL("skills/tenso-ui/", repo);
const read = (url: URL) => readFileSync(url, "utf-8");

/** Every Markdown file of the skill, keyed by its path inside the skill folder. */
function skillFiles(dir: URL, prefix = ""): Map<string, string> {
  const files = new Map<string, string>();
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = `${prefix}${entry.name}`;
    if (entry.isDirectory()) {
      for (const [key, value] of skillFiles(new URL(`${entry.name}/`, dir), `${rel}/`)) files.set(key, value);
    } else {
      files.set(rel, read(new URL(entry.name, dir)));
    }
  }
  return files;
}

const files = skillFiles(skillDir);
const markdown = [...files]
  .filter(([name]) => name.endsWith(".md"))
  .map(([, text]) => text)
  .join("\n");

describe("agent skill", () => {
  test("follows the Agent Skills format", () => {
    const skill = files.get("SKILL.md") ?? "";
    const frontmatter = skill.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? "";
    assert.match(frontmatter, /^name: tenso-ui$/m, "name must match the folder");
    const description = frontmatter.match(/^description: (.+)$/m)?.[1] ?? "";
    assert.ok(description.length > 0 && description.length <= 1024, "description must be 1 to 1024 characters");
    assert.ok(skill.split("\n").length < 500, "SKILL.md should stay under 500 lines");
  });

  test("evals are valid JSON", () => {
    const evals = JSON.parse(files.get("evals/evals.json") ?? "{}") as { skill_name?: string; evals?: unknown[] };
    assert.equal(evals.skill_name, "tenso-ui");
    assert.ok((evals.evals ?? []).length > 0);
  });

  // The skill names commands and tools by hand; this catches one that was renamed or removed.
  test("only names CLI commands that exist", () => {
    const source = read(new URL("packages/cli/src/index.ts", repo));
    const commands = new Set([...source.matchAll(/\.command\("([a-z]+)"\)/g)].map((m) => m[1]));
    commands.add("layout").add("page"); // add layout, add page
    const named = [...markdown.matchAll(/(?:npx tenso-ui|pnpm exec tenso)\s+([a-z]+)/g)].map((m) => m[1]);
    assert.ok(named.length > 0);
    for (const name of named) assert.ok(commands.has(name), `unknown command in the skill: ${name}`);
  });

  test("only names MCP tools that exist, and names all of them", () => {
    const source = read(new URL("packages/cli/src/commands/mcp.ts", repo));
    const tools = new Set([...source.matchAll(/registerTool\(\s*"([a-z_]+)"/g)].map((m) => m[1]));
    const named = new Set([...markdown.matchAll(/`([a-z]+_[a-z_]+)`/g)].map((m) => m[1]));
    for (const name of named) assert.ok(tools.has(name), `unknown MCP tool in the skill: ${name}`);
    for (const name of tools) assert.ok(named.has(name), `the skill doesn't name the MCP tool ${name}`);
  });

  // npm only packs packages/cli, so the build copies the skill in (npx skills sync reads it from there).
  test("the CLI build ships the same skill", { skip: !existsSync(new URL("packages/cli/skills", repo)) }, () => {
    const copy = skillFiles(new URL("packages/cli/skills/tenso-ui/", repo));
    assert.deepEqual([...copy.keys()].sort(), [...files.keys()].sort());
    for (const [name, text] of files) assert.equal(copy.get(name), text, `${name} differs: run pnpm build`);
  });
});
