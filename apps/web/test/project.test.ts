import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { DEFAULT_THEME, encodePreset, encodeThemeId } from "@tenso-ui/core";
import {
  DEFAULT_PROJECT,
  layoutCode,
  pageCode,
  parseProject,
  projectFromSearch,
  projectSearch,
  routeError,
  serializeProject,
  THEME_EXAMPLE_PAGES,
  type Project,
} from "../src/lib/project";

/** Blocks are "<category>-<n>"; anything else (primitives, unknown names) isn't a block. */
const categoryOf = (name: string) => /^([a-z-]+)-\d+$/.exec(name)?.[1];

const blue = encodeThemeId({ ...DEFAULT_THEME, color: "blue" });

const project: Project = {
  theme: blue,
  layout: { navbar: "navbar-2", footer: "footer-1" },
  pages: [
    { route: "/", blocks: ["hero-1", "logos-1", "hero-1"] },
    { route: "/pricing", blocks: ["pricing-1"] },
    { route: "/empty", blocks: [] },
  ],
};

describe("routes", () => {
  test("accept the root and static lowercase segments", () => {
    for (const route of ["/", "/pricing", "/about-us/team_2"]) assert.equal(routeError(route), null, route);
  });

  test("reject what the CLI rejects", () => {
    for (const route of ["pricing", "/pricing/", "//a", "/About", "/[slug]", "/-a"]) {
      assert.notEqual(routeError(route), null, route);
    }
  });
});

describe("stored project", () => {
  test("round-trips through localStorage", () => {
    assert.deepEqual(parseProject(serializeProject(project), categoryOf), project);
  });

  test("version 1 pages give their first navbar and last footer to the layout", () => {
    const stored = {
      version: 1,
      theme: blue,
      pages: [
        { route: "/", code: pageCode(["navbar-1", "hero-1", "footer-2"]) },
        { route: "/about", code: pageCode(["navbar-2", "logos-1", "footer-3"]) },
      ],
    };
    assert.deepEqual(parseProject(JSON.stringify(stored), categoryOf), {
      theme: blue,
      layout: { navbar: "navbar-1", footer: "footer-3" },
      pages: [
        { route: "/", blocks: ["hero-1"] },
        { route: "/about", blocks: ["logos-1"] },
      ],
    });
  });

  test("drops what it can't use and keeps the rest", () => {
    const stored = {
      version: 2,
      theme: "not-a-theme",
      layout: "!!!",
      pages: [
        { route: "/", code: pageCode(["hero-1"]) },
        { route: "/", code: pageCode(["logos-1"]) },
        { route: "bad route", code: pageCode(["hero-1"]) },
        { route: "/broken", code: "!!!" },
        // A page code holding an id the site doesn't know, then hero-2 (4).
        { route: "/mixed", code: encodePreset([999, 4]) },
      ],
    };
    assert.deepEqual(parseProject(JSON.stringify(stored), categoryOf), {
      theme: DEFAULT_PROJECT.theme,
      layout: { navbar: null, footer: null },
      pages: [
        { route: "/", blocks: ["hero-1"] },
        { route: "/broken", blocks: [] },
        { route: "/mixed", blocks: ["hero-2"] },
      ],
    });
  });

  test("returns null for nothing usable", () => {
    for (const json of [null, "", "{", JSON.stringify({ version: 3, pages: [] }), JSON.stringify({ version: 2 })]) {
      assert.equal(parseProject(json, categoryOf), null, String(json));
    }
    assert.equal(parseProject(JSON.stringify({ version: 2, theme: blue, pages: [] }), categoryOf), null);
  });
});

describe("shared links", () => {
  test("round-trip theme, layout and pages; empty pages are left out", () => {
    const search = projectSearch(project, { pages: true });
    const linked = projectFromSearch(search, DEFAULT_PROJECT, categoryOf, { pages: true });
    assert.deepEqual(linked, { ...project, pages: project.pages.filter((page) => page.blocks.length > 0) });
  });

  test("/themes links carry only the theme", () => {
    const search = projectSearch(project, { pages: false });
    assert.equal(search, `?theme=${blue}`);
    assert.deepEqual(projectFromSearch(search, DEFAULT_PROJECT, categoryOf, { pages: true }), {
      ...DEFAULT_PROJECT,
      theme: blue,
    });
  });

  test("an empty layout param clears the layout", () => {
    const search = `?theme=${blue}&layout=&page=/=${pageCode(["hero-1"])}`;
    assert.deepEqual(projectFromSearch(search, DEFAULT_PROJECT, categoryOf, { pages: true }).layout, {
      navbar: null,
      footer: null,
    });
  });

  test("links from before the layout move their navbar and footer into it", () => {
    const search = `?page=/=${pageCode(["navbar-3", "hero-1", "footer-2"])}`;
    const linked = projectFromSearch(search, DEFAULT_PROJECT, categoryOf, { pages: true });
    assert.deepEqual(linked.layout, { navbar: "navbar-3", footer: "footer-2" });
    assert.deepEqual(linked.pages, [{ route: "/", blocks: ["hero-1"] }]);
  });

  test("ignore invalid themes, routes and codes", () => {
    const search = `?theme=nope&page=nope=${pageCode(["hero-1"])}&page=/=!!!`;
    assert.deepEqual(projectFromSearch(search, DEFAULT_PROJECT, categoryOf, { pages: true }), DEFAULT_PROJECT);
  });
});

describe("templates", () => {
  test("every example page /themes shows encodes to a page code", () => {
    for (const page of THEME_EXAMPLE_PAGES) assert.ok(pageCode(page.blocks), page.route);
    assert.ok(layoutCode(DEFAULT_PROJECT.layout));
  });
});
