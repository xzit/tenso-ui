import Link from "next/link";
import { Logo } from "~/components/logo";

const links = [
  { text: "Documentation", href: "/docs" },
  { text: "Blocks", href: "/docs/blocks" },
  { text: "Primitives", href: "/docs/primitives" },
  { text: "CLI", href: "/docs/cli" },
  { text: "Changelog", href: "/docs/changelog" },
  { text: "llms.txt", href: "/llms.txt" },
];

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 py-10 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-2">
          <Link href="/" className="inline-flex items-center gap-2.5 font-semibold">
            <Logo className="size-5" />
            tenso/ui
          </Link>
          <p className="text-sm text-fd-muted-foreground">Open-source blocks and themes for websites you own.</p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-fd-muted-foreground">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="transition-colors hover:text-fd-foreground">
              {link.text}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
