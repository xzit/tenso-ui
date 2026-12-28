import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";

// A tsx example with a file title ("app/page.tsx") stands for a whole file, so readers can paste
// it. This test compiles every one of them against the real components, so an example can't keep
// a prop or an import that a component no longer has. Untitled tsx blocks are fragments and are
// skipped. Local modules the examples import (./actions, ./icons, MDX posts) get small stubs, and so
// do the routers of other frameworks, which this site doesn't install.
const web = new URL("../", import.meta.url);
const docs = new URL("content/docs/", web);
// Inside apps/web, so the examples resolve react and the @/ aliases from its node_modules and tsconfig.
const out = new URL("node_modules/.cache/doc-snippets/", web);
const registry = fileURLToPath(new URL("../../packages/registry/src/", web));

const STUBS: Record<string, string> = {
  "actions.ts": [
    "export const subscribe = async (_: FormData) => {};",
    "export const sendMessage = async (_: FormData) => {};",
    "export const addToCart = async (_: FormData) => {};",
    "export const updateCart = async (_: FormData) => {};",
    "export const startCheckout = async (_: FormData) => {};",
    "type Fields = { name?: string; email?: string; message?: string };",
    "export const submitMessage = async (_: unknown, _form: FormData): Promise<{ errors?: Fields; values?: Fields; sent?: boolean; failed?: boolean }> => ({});",
    "export const submitEmail = async (_: unknown, _form: FormData): Promise<{ error?: string; value?: string; done?: boolean }> => ({});",
  ].join("\n"),
  "icons.tsx": [
    'import type * as React from "react";',
    "export const InstagramIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} />;",
  ].join("\n"),
};

const MODULES = `
declare module "*.mdx" {
  const Post: () => React.JSX.Element;
  export default Post;
}
declare module "*.css";
declare module "*.css?url" {
  const url: string;
  export default url;
}
declare module "react-router" {
  type Part = () => React.JSX.Element;
  export const Links: Part, Meta: Part, Outlet: Part, Scripts: Part, ScrollRestoration: Part;
}
declare module "@tanstack/react-router" {
  type Part = () => React.JSX.Element;
  export const HeadContent: Part, Scripts: Part;
  export function createRootRoute(options: {
    head: () => { meta: object[]; links: object[] };
    shellComponent: (props: { children: React.ReactNode }) => React.JSX.Element;
  }): unknown;
}
`;

function pages(dir: URL): URL[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? pages(new URL(`${entry.name}/`, dir))
      : entry.name.endsWith(".mdx")
        ? [new URL(entry.name, dir)]
        : [],
  );
}

describe("docs examples", () => {
  test("every component page has its examples for each framework", () => {
    for (const section of ["blocks/", "primitives/"]) {
      for (const page of pages(new URL(section, docs))) {
        const source = readFileSync(page, "utf8");
        const count = (tab: string) => source.split(` tab="${tab}"`).length - 1;
        if (!source.includes("<InstallCommand")) continue;
        assert.ok(count("React") > 0, `${page.pathname}: no example with tabs`);
        assert.ok(
          count("Astro") >= source.split(' tab-group="ui"').length - 1,
          `${page.pathname}: an Astro tab is missing`,
        );
      }
    }
  });

  test("every titled tsx example compiles against the components", () => {
    rmSync(out, { recursive: true, force: true });
    const files: string[] = [];
    for (const page of pages(docs)) {
      const source = readFileSync(page, "utf8");
      const examples = [...source.matchAll(/```tsx title="([^"]+)"[^\n]*\n([\s\S]*?)```/g)].map(([, title, code]) => {
        if (title === "app/root.tsx") assert.doesNotMatch(code!, /"@\//, `${page.pathname}: React Router uses "~/"`);
        return code!;
      });
      examples.forEach((code, index) => {
        const name = page.pathname.slice(docs.pathname.length).replace(/[^a-z0-9]+/gi, "_");
        const dir = new URL(`${name}_${index}/`, out);
        mkdirSync(dir, { recursive: true });
        writeFileSync(new URL("example.tsx", dir), code);
        for (const [file, stub] of Object.entries(STUBS)) writeFileSync(new URL(file, dir), stub);
        files.push(fileURLToPath(new URL("example.tsx", dir)));
      });
    }
    writeFileSync(new URL("modules.d.ts", out), MODULES);
    writeFileSync(
      new URL("tsconfig.json", out),
      JSON.stringify({
        extends: fileURLToPath(new URL("tsconfig.json", web)),
        // React Router's projects use "~/" where the others use "@/".
        compilerOptions: {
          incremental: false,
          noEmit: true,
          paths: { "@/*": [`${registry}*`], "~/*": [`${registry}*`] },
        },
        // Listed one by one: the base config's exclude would drop a node_modules glob.
        files: [fileURLToPath(new URL("modules.d.ts", out)), ...files],
        include: [],
      }),
    );
    assert.ok(files.length > 0, "no titled tsx examples found");

    try {
      execFileSync(fileURLToPath(new URL("node_modules/.bin/tsc", web)), ["-p", fileURLToPath(out)], {
        encoding: "utf8",
      });
    } catch (error) {
      const output = (error as { stdout?: string }).stdout ?? String(error);
      // Paths read as the page and the example's number, such as blocks__hero__hero_1_mdx_0.
      assert.fail(`Docs examples don't compile:\n${output.replaceAll("node_modules/.cache/doc-snippets/", "")}`);
    }
  });
});
