import type { BaseLayoutProps } from "@fumadocs/base-ui/layouts/shared";
import { Logo } from "../components/logo";

/**
 * The three docs sections. Both top bars link to them; the docs bar marks the one
 * whose `prefix` is the longest match for the current path (see `DocsHeader`).
 */
export const SECTION_LINKS = [
  { text: "Documentation", url: "/docs", prefix: "/docs" },
  { text: "Blocks", url: "/docs/blocks", prefix: "/docs/blocks" },
  { text: "Primitives", url: "/docs/primitives", prefix: "/docs/primitives" },
];

/**
 * Options shared by the home and docs layouts, so both top bars show the same title,
 * links and GitHub button.
 */
export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: (
        <>
          <Logo className="size-5" />
          <span className="font-semibold">tenso/ui</span>
        </>
      ),
    },
    links: [
      ...SECTION_LINKS.map(({ text, url }) => ({ text, url })),
      { text: "Builder", url: "/builder" },
      { text: "Themes", url: "/themes" },
    ],
    // The repository stays on the xzit account: Vercel's free plan has no organizations.
    githubUrl: "https://github.com/xzit/tenso-ui",
  };
}
