import * as React from "react";
import { ButtonLink, buttonClass } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export interface Navbar1Link {
  /** Text of the link. */
  label: string;
  /** URL of the link. */
  href: string;
}

export interface Navbar1Props {
  /** Logo shown at the start. Shows a text placeholder when left out. */
  logo?: React.ReactNode;
  /** Where the logo links to. Defaults to the home page. */
  logoHref?: string;
  /** Links next to the logo, each with a `label` and an `href`. Shows sample links when left out. */
  links?: Navbar1Link[];
  /**
   * Outline button at the end. Link with a `label` and an `href`.
   * @defaultValue { label: "Log in", href: "#" }
   */
  secondaryCta?: Navbar1Link;
  /**
   * Main button at the end. Link with a `label` and an `href`.
   * @defaultValue { label: "Sign up", href: "#" }
   */
  primaryCta?: Navbar1Link;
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

export function Navbar1({
  logo = <span className="font-heading text-lg font-(--heading-weight) tracking-(--heading-tracking)">Logo</span>,
  logoHref = "/",
  links = [
    { label: "Product", href: "#features" },
    { label: "Pricing", href: "#pricing" },
    { label: "Customers", href: "#testimonials" },
    { label: "Blog", href: "#blog" },
  ],
  secondaryCta = { label: "Log in", href: "#" },
  primaryCta = { label: "Sign up", href: "#" },
  menuIcon = defaultMenuIcon,
  closeIcon = defaultCloseIcon,
  children,
  className,
}: Navbar1Props) {
  return (
    <header
      data-slot="navbar"
      className={cn("sticky top-0 z-40 w-full border-b border-border bg-background", className)}
    >
      <Container className="grid h-16 grid-cols-[1fr_auto] items-center gap-6 md:grid-cols-[1fr_auto_1fr]">
        <a href={logoHref} className="justify-self-start text-foreground">
          {logo}
        </a>

        <nav aria-label="Main" className="hidden items-center gap-8 md:flex">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 justify-self-end">
          {children}
          <div className="hidden items-center gap-2 md:flex">
            {secondaryCta && (
              <ButtonLink href={secondaryCta.href} size="sm" variant="ghost">
                {secondaryCta.label}
              </ButtonLink>
            )}
            {primaryCta && (
              <ButtonLink href={primaryCta.href} size="sm">
                {primaryCta.label}
              </ButtonLink>
            )}
          </div>

          <Dialog>
            <DialogTrigger
              aria-label="Open menu"
              className={buttonClass({ variant: "ghost", size: "icon", className: "md:hidden" })}
            >
              {menuIcon}
            </DialogTrigger>
            <DialogContent side="right" aria-label="Menu">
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
              <Separator />
              <div className="flex flex-col gap-2">
                {secondaryCta && (
                  <ButtonLink href={secondaryCta.href} variant="outline">
                    {secondaryCta.label}
                  </ButtonLink>
                )}
                {primaryCta && <ButtonLink href={primaryCta.href}>{primaryCta.label}</ButtonLink>}
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </Container>
    </header>
  );
}
