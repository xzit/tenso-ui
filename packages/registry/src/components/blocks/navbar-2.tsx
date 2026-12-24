import * as React from "react";
import { ButtonLink, buttonClass } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export interface Navbar2Link {
  /** Text of the link. */
  label: string;
  /** URL of the link. */
  href: string;
}

export interface Navbar2Props {
  /** Logo shown in the center. Shows a text placeholder when left out. */
  logo?: React.ReactNode;
  /** Where the logo links to. Defaults to the home page. */
  logoHref?: string;
  /**
   * Links on both sides of the logo, each with a `label` and an `href`. The first half goes on the left and the rest
   * on the right. Shows sample links when left out.
   */
  links?: Navbar2Link[];
  /**
   * Button at the end, after the right-hand links. Link with a `label` and an `href`.
   * @defaultValue { label: "Book a table", href: "#" }
   */
  cta?: Navbar2Link;
  /** Icon of the mobile menu button. Pass your own SVG or icon component. */
  menuIcon?: React.ReactNode;
  /** Icon of the button that closes the mobile menu. */
  closeIcon?: React.ReactNode;
  /** Your own controls at the end, such as a theme toggle. They stay visible on phones. */
  children?: React.ReactNode;
  /** Classes added to the header. */
  className?: string;
}

const defaultMenuIcon = (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M4 6h16M4 12h16M4 18h16" />
  </svg>
);

const defaultCloseIcon = (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
);

const linkClass = "text-sm text-muted-foreground transition-colors hover:text-foreground";

export function Navbar2({
  logo = <span className="font-heading text-xl font-(--heading-weight) tracking-(--heading-tracking)">Logo</span>,
  logoHref = "/",
  links = [
    { label: "Menu", href: "#menu" },
    { label: "About", href: "#about" },
    { label: "Events", href: "#events" },
    { label: "Contact", href: "#contact" },
  ],
  cta = { label: "Book a table", href: "#" },
  menuIcon = defaultMenuIcon,
  closeIcon = defaultCloseIcon,
  children,
  className,
}: Navbar2Props) {
  const half = Math.ceil(links.length / 2);
  const start = links.slice(0, half);
  const end = links.slice(half);

  return (
    <header
      data-slot="navbar"
      className={cn("sticky top-0 z-40 w-full border-b border-border bg-background", className)}
    >
      <Container className="grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-6">
        <nav aria-label="Main" className="hidden items-center gap-8 justify-self-start md:flex">
          {start.map((link) => (
            <a key={link.href} href={link.href} className={linkClass}>
              {link.label}
            </a>
          ))}
        </nav>

        <Dialog>
          <DialogTrigger
            aria-label="Open menu"
            className={buttonClass({ variant: "ghost", size: "icon", className: "justify-self-start md:hidden" })}
          >
            {menuIcon}
          </DialogTrigger>
          <DialogContent side="left" aria-label="Menu">
            <div className="flex items-center justify-between">
              <DialogTitle className="text-base">Menu</DialogTitle>
              <DialogClose aria-label="Close menu" className={buttonClass({ variant: "ghost", size: "icon" })}>
                {closeIcon}
              </DialogClose>
            </div>
            <nav aria-label="Mobile" className="flex flex-col gap-1">
              {links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="rounded-md px-2 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  {link.label}
                </a>
              ))}
            </nav>
            {cta && (
              <ButtonLink href={cta.href} className="mt-auto">
                {cta.label}
              </ButtonLink>
            )}
          </DialogContent>
        </Dialog>

        <a href={logoHref} className="text-foreground">
          {logo}
        </a>

        <div className="flex items-center gap-8 justify-self-end">
          {end.length > 0 && (
            <nav aria-label="More" className="hidden items-center gap-8 md:flex">
              {end.map((link) => (
                <a key={link.href} href={link.href} className={linkClass}>
                  {link.label}
                </a>
              ))}
            </nav>
          )}
          {(children || cta) && (
            <div className="flex items-center gap-2">
              {children}
              {cta && (
                <ButtonLink href={cta.href} size="sm" className="hidden md:inline-flex">
                  {cta.label}
                </ButtonLink>
              )}
            </div>
          )}
        </div>
      </Container>
    </header>
  );
}
