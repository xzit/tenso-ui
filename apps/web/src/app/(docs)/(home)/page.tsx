import { ServerCodeBlock } from "@fumadocs/base-ui/components/codeblock.rsc";
import { Step, Steps } from "@fumadocs/base-ui/components/steps";
import { DEFAULT_THEME, encodeThemeId } from "@tenso-ui/core";
import type { Metadata } from "next";
import {
  ArrowRightIcon,
  BotIcon,
  BoxesIcon,
  FeatherIcon,
  LayoutTemplateIcon,
  PencilRulerIcon,
  PlusIcon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { AgentTerminal } from "~/components/agent-terminal";
import { absoluteUrl, JsonLd } from "~/components/json-ld";
import { previewImage } from "~/components/block-grid";
import { PREVIEW_ASPECT_RATIO } from "~/lib/previews";
import { CliCommand } from "~/components/component-preview";
import { blockCategories } from "~/lib/block-categories";
import { pageMetadata, siteName } from "~/lib/metadata";
import { DEFAULT_LAYOUT, layoutCode, pageCode } from "~/lib/project";
import { getRegistryIndex } from "~/lib/registry";
import { PAGE_TEMPLATES } from "~/lib/templates";

const description =
  "Free, open-source website blocks built with Tailwind CSS. Theme them, lay out pages in a visual builder and copy the code into your project with one CLI.";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "tenso/ui · Tailwind CSS blocks for building websites",
    description,
    path: "/",
  }),
  // The home page title stands alone, without the " · tenso/ui" template.
  title: {
    absolute: "tenso/ui · Tailwind CSS blocks for building websites",
  },
};

const usage = `import { Hero1 } from "@/components/blocks/hero-1";

export default function Page() {
  return (
    <Hero1
      title="Fresh bread every morning"
      description="Order by 8 PM and pick it up warm the next day."
      primaryCta={{ label: "Order now", href: "/order" }}
    />
  );
}`;

const homeTemplate = PAGE_TEMPLATES.find((template) => template.id === "home")!;
const homePageCode = pageCode(homeTemplate.blocks);
const defaultLayoutCode = layoutCode(DEFAULT_LAYOUT);
const defaultThemeId = encodeThemeId(DEFAULT_THEME);
const createExample = `create --layout ${defaultLayoutCode} --page /=${homePageCode} --theme ${defaultThemeId}`;
const existingProjectExample = [
  "init",
  `theme use ${defaultThemeId}`,
  `add layout ${defaultLayoutCode}`,
  `add page / ${homePageCode}`,
];

const features = [
  {
    icon: LayoutTemplateIcon,
    title: "Visual builder",
    text: "Stack blocks into pages, try themes and preview every device, right in your browser, with no account.",
    href: "/builder",
    className: "lg:col-span-7",
  },
  {
    icon: BotIcon,
    title: "Built for AI agents",
    text: "An MCP server and llms.txt let your agent search, read and add blocks for you.",
    href: "/docs/cli",
    className: "lg:col-span-5",
  },
  {
    icon: PencilRulerIcon,
    title: "Starts as a wireframe",
    text: "Blocks ship in grays with sample content, so your brand goes on top.",
    className: "lg:col-span-4",
  },
  {
    icon: FeatherIcon,
    title: "No runtime dependencies",
    text: "Just native HTML, Tailwind CSS and cn.",
    className: "lg:col-span-4",
  },
  {
    icon: BoxesIcon,
    title: "Your framework",
    text: "Next.js, React Router, TanStack Start, Vite or Astro, with React or native Astro components.",
    className: "lg:col-span-4",
  },
];

const faqs = [
  {
    question: "Is it free?",
    answer:
      "Yes, free and open source under MIT, for good. Any paid blocks would be extras, never a toll on what you already use.",
  },
  {
    question: "Do I need shadcn/ui?",
    answer: "No. tenso/ui has its own config, primitives and CLI, and only needs Tailwind CSS v4.",
  },
  {
    question: "Which frameworks does it support?",
    answer:
      "Next.js, React Router, TanStack Start, Vite and Astro, with React components, or native Astro components in Astro (experimental).",
  },
  {
    question: "Do I need an account for the builder?",
    answer: "No. Your pages and theme stay in your browser until you create the project.",
  },
  {
    question: "How do AI agents use it?",
    answer: "Run tenso mcp and your agent can search, read and add blocks. The docs are also in llms.txt.",
  },
  {
    question: "If I own the code, how do I get updates?",
    answer: "tenso diff shows what changed in the registry, and you decide what to bring in.",
  },
];

/**
 * WebSite tells search engines the site's name, which they show next to its results; the
 * SoftwareApplication describes the free CLI that every page of the site leads to.
 */
const homeJsonLd = [
  { "@type": "WebSite", name: siteName, url: absoluteUrl("/"), description },
  {
    "@type": "SoftwareApplication",
    name: "tenso-ui",
    description: "CLI that copies Tailwind CSS blocks, primitives, page presets and themes into your project.",
    url: absoluteUrl("/docs/cli"),
    downloadUrl: "https://www.npmjs.com/package/tenso-ui",
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Windows, macOS, Linux",
    license: "https://opensource.org/licenses/MIT",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  },
];

/**
 * The pill above the headline. Point it at the newest release (or a page about what's new) and
 * change it with each one; null hides it.
 */
const announcement: { text: string; href: string } | null = {
  text: "0.3.0: native Astro components",
  href: "/docs/changelog",
};

function IconBox({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-fd-card text-fd-muted-foreground">
      <Icon className="size-4" aria-hidden />
    </span>
  );
}

export default async function HomePage() {
  const index = await getRegistryIndex();
  const primitives = index.filter((entry) => entry.type === "registry:ui");
  const blocks = index.filter((entry) => entry.type === "registry:block");
  // One tile per category, with the screenshot of its first block.
  const categories = Object.entries(blockCategories).flatMap(([id, category]) => {
    const members = blocks.filter((block) => block.category === id);
    const first = members[0];
    if (!first) return [];
    const light = previewImage(first.name, "light");
    const dark = previewImage(first.name, "dark") ?? light;
    return [{ ...category, count: members.length, light, dark }];
  });

  const builderLight = previewImage("template-home", "light");
  const builderDark = previewImage("template-home", "dark") ?? builderLight;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-24 px-6 py-24">
      {homeJsonLd.map((data) => (
        <JsonLd key={data["@type"]} data={data} />
      ))}
      <section className="flex max-w-3xl flex-col gap-6">
        {announcement && (
          <Link
            href={announcement.href}
            className="inline-flex w-fit items-center gap-1.5 rounded-full border bg-fd-secondary px-3 py-1 text-xs font-medium text-fd-secondary-foreground transition-colors hover:bg-fd-accent"
          >
            {announcement.text}
            <ArrowRightIcon className="size-3.5" aria-hidden />
          </Link>
        )}
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          The ultimate website toolkit, for you and your AI coding agent.
        </h1>
        <p className="text-lg text-fd-muted-foreground">
          Open-source blocks, primitives and themes built with Tailwind CSS. Design pages in the browser, then bring
          them into your project with one command, or let your AI agent do it for you.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/builder"
            className="rounded-md bg-fd-primary px-4 py-2 text-sm font-medium text-fd-primary-foreground"
          >
            Start building
          </Link>
          <Link href="/docs/installation" className="rounded-md border px-4 py-2 text-sm font-medium">
            Read the docs
          </Link>
        </div>
      </section>

      <section className="flex flex-col gap-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex max-w-2xl flex-col gap-2">
            <h2 className="text-2xl font-semibold tracking-tight">Blocks for every section</h2>
            <p className="text-fd-muted-foreground">
              {blocks.length} blocks in {categories.length} categories, built from {primitives.length} primitives. Each
              one renders sample content when you pass no props, so you can lay out a page before the copy is ready.
            </p>
          </div>
          <div className="flex gap-4 text-sm font-medium">
            <Link href="/docs/blocks" className="underline underline-offset-4">
              See all blocks
            </Link>
            <Link href="/docs/primitives" className="underline underline-offset-4">
              Primitives
            </Link>
          </div>
        </div>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
          {categories.map((category) => (
            <li key={category.slug}>
              <Link href={`/docs/blocks/${category.slug}`} className="group flex flex-col gap-2">
                <div
                  className="overflow-hidden rounded-lg border bg-fd-muted transition-colors group-hover:border-fd-primary/40"
                  style={{ aspectRatio: PREVIEW_ASPECT_RATIO }}
                >
                  {category.light && category.dark && (
                    <>
                      <img
                        src={category.light}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover object-top dark:hidden"
                      />
                      <img
                        src={category.dark}
                        alt=""
                        loading="lazy"
                        className="hidden size-full object-cover object-top dark:block"
                      />
                    </>
                  )}
                </div>
                <span className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium">{category.title}</span>
                  <span className="text-fd-muted-foreground">{category.count}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-8">
        <h2 className="text-2xl font-semibold tracking-tight">Everything you need to ship a website</h2>
        <ul className="grid gap-4 lg:grid-cols-12">
          {features.map((feature, i) => {
            const content = (
              <>
                <IconBox icon={feature.icon} />
                <div className="flex flex-col gap-1">
                  <h3 className="font-semibold">{feature.title}</h3>
                  <p className="text-sm text-fd-muted-foreground">{feature.text}</p>
                </div>
                {i === 1 && <AgentTerminal />}
                {i === 0 && builderLight && builderDark && (
                  <div className="relative -mb-6 mt-auto aspect-[16/10] overflow-hidden rounded-t-lg border border-b-0 bg-fd-muted">
                    <img
                      src={builderLight}
                      alt=""
                      loading="lazy"
                      className="absolute inset-0 size-full object-cover object-top dark:hidden"
                    />
                    <img
                      src={builderDark}
                      alt=""
                      loading="lazy"
                      className="hidden absolute inset-0 size-full object-cover object-top dark:block"
                    />
                  </div>
                )}
              </>
            );
            const tile = "flex h-full flex-col gap-4 overflow-hidden rounded-xl border bg-fd-card p-6";
            return (
              <li key={feature.title} className={feature.className}>
                {feature.href ? (
                  <Link href={feature.href} className={`${tile} transition-colors hover:border-fd-primary/40`}>
                    {content}
                  </Link>
                ) : (
                  <div className={tile}>{content}</div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="flex flex-col gap-8">
        <div className="flex max-w-2xl flex-col gap-2">
          <h2 className="text-2xl font-semibold tracking-tight">Design in the browser, ship in your repo</h2>
          <p className="text-fd-muted-foreground">
            Try a theme and lay out the pages here, with no account. One command then creates the project with all of
            it, as code you own.
          </p>
        </div>
        <Steps>
          <Step>
            <div className="flex min-w-0 flex-col gap-2 pb-10">
              <h3 className="font-medium leading-8">Design your site</h3>
              <p className="text-sm text-fd-muted-foreground">
                In the builder, start each page from a template or stack blocks one by one, and pick colors, fonts and
                radius in its Theme tab. Your pages stay in this browser. Only need a theme? Try it on example pages in
                Themes.
              </p>
              <div className="flex gap-4">
                <Link href="/builder" className="text-sm font-medium underline underline-offset-4">
                  Open the builder
                </Link>
                <Link href="/themes" className="text-sm font-medium underline underline-offset-4">
                  Themes
                </Link>
              </div>
            </div>
          </Step>
          <Step>
            <div className="flex min-w-0 flex-col gap-3 pb-10">
              <h3 className="font-medium leading-8">Create a project, or add to yours</h3>
              <div className="flex flex-col gap-2">
                <h4 className="text-sm font-medium">New project</h4>
                <CliCommand args={createExample} />
                <p className="text-sm text-fd-muted-foreground">
                  Sets up Next.js, React Router, TanStack Start, Vite or Astro with the theme and every page.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <h4 className="text-sm font-medium">Existing project</h4>
                <CliCommand args={existingProjectExample} />
                <p className="text-sm text-fd-muted-foreground">
                  Needs React 19, Tailwind CSS v4 and an import alias such as <code>@/*</code>.
                </p>
              </div>
            </div>
          </Step>
          <Step>
            <div className="flex min-w-0 flex-col gap-3">
              <h3 className="font-medium leading-8">Make it yours</h3>
              <p className="text-sm text-fd-muted-foreground">
                Every block is a file in your project. Pass your copy as props, or change the code.{" "}
                <code>tenso add hero-1</code> brings one more block with the primitives it uses.
              </p>
              <ServerCodeBlock lang="tsx" code={usage} codeblock={{ title: "app/page.tsx" }} />
            </div>
          </Step>
        </Steps>
      </section>

      <figure className="mx-auto flex max-w-3xl flex-col items-center gap-6 text-center sm:flex-row sm:gap-10 sm:text-left">
        <img
          src="/people/xzit.webp"
          alt="Xzit"
          width={160}
          height={160}
          loading="lazy"
          className="size-28 shrink-0 rounded-full border object-cover sm:size-40"
        />
        <div className="flex flex-col gap-4">
          <blockquote className="text-xl font-medium leading-relaxed tracking-tight sm:text-2xl">
            “I wanted to build websites from plain blocks I could read, theme and keep, with nothing installed that I
            didn&apos;t need and in whatever framework the project calls for. tenso/ui is that toolkit, and now
            it&apos;s yours too.”
          </blockquote>
          <figcaption className="text-sm text-fd-muted-foreground">
            <a href="https://github.com/xzit" className="font-medium text-fd-foreground underline underline-offset-4">
              Xzit
            </a>
            , creator of tenso/ui
          </figcaption>
        </div>
      </figure>

      <section className="mx-auto flex w-full max-w-3xl flex-col gap-8">
        <div className="flex flex-col gap-2 text-center">
          <h2 className="text-2xl font-semibold tracking-tight">Frequently asked questions</h2>
          <p className="text-fd-muted-foreground">We asked ourselves the hard questions, so you don&apos;t have to.</p>
        </div>
        <div className="divide-y border-y">
          {faqs.map((faq) => (
            <details
              key={faq.question}
              className="group py-4 [interpolate-size:allow-keywords] [&::details-content]:h-0 [&::details-content]:overflow-y-clip [&::details-content]:transition-[height,content-visibility] [&::details-content]:transition-discrete [&::details-content]:duration-200 motion-reduce:[&::details-content]:transition-none open:[&::details-content]:h-auto"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
                {faq.question}
                <PlusIcon
                  className="size-4 shrink-0 text-fd-muted-foreground transition-transform group-open:rotate-45"
                  aria-hidden
                />
              </summary>
              <p className="mt-2 text-fd-muted-foreground">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="flex flex-col items-center gap-6 rounded-xl border bg-fd-card px-6 py-12 text-center sm:px-10 sm:py-16">
        <div className="flex flex-col gap-2">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Start building your next website</h2>
          <p className="text-fd-muted-foreground">Lay out the pages in the builder, then ship them as code you own.</p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            href="/builder"
            className="rounded-md bg-fd-primary px-4 py-2 text-sm font-medium text-fd-primary-foreground"
          >
            Start building
          </Link>
          <Link href="/docs/installation" className="rounded-md border px-4 py-2 text-sm font-medium">
            Read the docs
          </Link>
        </div>
      </section>
    </main>
  );
}
