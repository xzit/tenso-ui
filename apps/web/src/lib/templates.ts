import templates from "./templates.json";

/**
 * Page templates: ready-made pages that /builder fills an empty page with, and
 * the example pages /themes previews a theme on. A template is only a route and an
 * ordered list of registry block names, so a new one is a new entry in templates.json
 * (plain JSON, so `pnpm previews` can read it too). Its thumbnail is the screenshot
 * `pnpm previews` saves as public/previews/template-<id>-<light|dark>.webp, or a
 * placeholder until that exists.
 */
export interface PageTemplate {
  /** URL-safe id. */
  id: string;
  title: string;
  description: string;
  /** Route the page gets when added to a project. */
  route: string;
  blocks: string[];
}

export const PAGE_TEMPLATES: PageTemplate[] = templates;
