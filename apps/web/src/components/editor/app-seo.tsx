import { BASE_COLORS, FONTS, THEME_COLORS } from "@tenso-ui/core";
import Link from "next/link";
import { absoluteUrl, JsonLd } from "~/components/json-ld";
import { blockCategories } from "~/lib/block-categories";
import { PAGE_TEMPLATES } from "~/lib/templates";

/**
 * /builder and /themes render their editor on the client, so the server HTML would hold
 * only a loading line. These sections give search engines and screen readers a heading,
 * a short description and what the editor offers. They are visually hidden.
 */

function webApplication(name: string, description: string, path: string) {
  return {
    "@type": "WebApplication",
    name,
    description,
    url: absoluteUrl(path),
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };
}

export const builderSeo = {
  title: "Visual website builder for Tailwind CSS",
  description:
    "Build pages from free Tailwind CSS blocks in your browser, try themes, preview every device and get one command that adds it all to your project.",
};

export const themesSeo = {
  title: "Tailwind CSS theme generator",
  description:
    "Pick colors or your brand color, fonts and radius, preview them on real pages in light and dark mode and apply the theme to your Tailwind CSS project.",
};

export function BuilderSeo() {
  return (
    <section className="sr-only">
      <JsonLd data={webApplication(builderSeo.title, builderSeo.description, "/builder")} />
      <h1>Visual website builder</h1>
      <p>
        Stack navbars, heroes, pricing tables, blogs and footers into pages, pick a theme and preview them on desktop,
        tablet and mobile. Your work stays in this browser, with no account. When it&apos;s ready, one command creates
        the project in Next.js, React Router, TanStack Start, Vite or Astro, with every page as code you own, or
        separate commands add the theme, the layout and the pages to a project you have.
      </p>
      <h2>Page templates</h2>
      <ul>
        {PAGE_TEMPLATES.map((template) => (
          <li key={template.id}>
            {template.title}: {template.description}
          </li>
        ))}
      </ul>
      <h2>Blocks</h2>
      <ul>
        {Object.values(blockCategories).map((category) => (
          <li key={category.slug}>
            <Link href={`/docs/blocks/${category.slug}`}>{category.title}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ThemesSeo() {
  return (
    <section className="sr-only">
      <JsonLd data={webApplication(themesSeo.title, themesSeo.description, "/themes")} />
      <h1>Tailwind CSS theme generator</h1>
      <p>
        Choose a theme color from Radix Colors and a gray to go with it, heading and body fonts, radius and shadow, and
        see them on real example pages. Copy the theme command, or open the theme in the builder to lay out your pages.
      </p>
      <p>
        Bring your own brand color as a hex code: its 12-step scale comes from Radix&apos;s custom palette generator,
        with your color on the solid step, in light and dark mode.
      </p>
      <h2>Theme colors</h2>
      <ul>
        {THEME_COLORS.map((color) => (
          <li key={color.id}>{color.title}</li>
        ))}
      </ul>
      <h2>Base colors</h2>
      <ul>
        {BASE_COLORS.map((color) => (
          <li key={color.id}>{color.title}</li>
        ))}
      </ul>
      <h2>Fonts</h2>
      <ul>
        {FONTS.map((font) => (
          <li key={font.id}>{font.name}</li>
        ))}
      </ul>
    </section>
  );
}
