import * as React from "react";
import { buttonClass } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export interface NavLink {
  /** Text of the link. */
  label: string;
  /** URL of the link. */
  href: string;
}

export interface NavAction {
  /** Name of the action, read by screen readers since the button shows only its icon. */
  label: string;
  /** URL the icon links to, such as the search page, the account or the cart. */
  href: string;
  /** Icon of the link. Pass your own SVG or icon component. */
  icon: React.ReactNode;
  /** Number shown in a small badge over the icon, such as the items in the cart. Hidden when 0 or left out. */
  count?: number;
}

export interface Navbar3Props {
  /** Logo shown at the start. Shows a text placeholder when left out. */
  logo?: React.ReactNode;
  /** Where the logo links to. Defaults to the home page. */
  logoHref?: string;
  /** Links in the middle, each with a `label` and an `href`. Shows sample links when left out. */
  links?: NavLink[];
  /** Icon links at the end, such as search, account and cart. They stay visible on phones. Shows the three samples when left out. */
  actions?: NavAction[];
  /** Icon of the mobile menu button. Pass your own SVG or icon component. */
  menuIcon?: React.ReactNode;
  /** Icon of the button that closes the mobile menu. */
  closeIcon?: React.ReactNode;
  /** Your own controls after the icons, such as a theme toggle or a button that opens the cart. They stay visible on phones. */
  children?: React.ReactNode;
  /** Classes added to the header. */
  className?: string;
}

const iconProps = {
  "aria-hidden": true,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const sampleActions: NavAction[] = [
  {
    label: "Search",
    href: "#search",
    icon: (
      <svg {...iconProps}>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
    ),
  },
  {
    label: "Account",
    href: "#account",
    icon: (
      <svg {...iconProps}>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </svg>
    ),
  },
  {
    label: "Cart",
    href: "#cart",
    count: 2,
    icon: (
      <svg {...iconProps}>
        <path d="M6 7h12l-1 13H7L6 7Z" />
        <path d="M9 10V6a3 3 0 0 1 6 0v4" />
      </svg>
    ),
  },
];

const defaultMenuIcon = (
  <svg {...iconProps}>
    <path d="M4 6h16M4 12h16M4 18h16" />
  </svg>
);

const defaultCloseIcon = (
  <svg {...iconProps}>
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
);

export function Navbar3({
  logo = <span className="font-heading text-lg font-(--heading-weight) tracking-(--heading-tracking)">Logo</span>,
  logoHref = "/",
  links = [
    { label: "Shop", href: "#shop" },
    { label: "New in", href: "#new" },
    { label: "Collections", href: "#collections" },
    { label: "About", href: "#about" },
  ],
  actions = sampleActions,
  menuIcon = defaultMenuIcon,
  closeIcon = defaultCloseIcon,
  children,
  className,
}: Navbar3Props) {
  return (
    <header
      data-slot="navbar"
      className={cn("sticky top-0 z-40 w-full border-b border-border bg-background", className)}
    >
      <Container className="flex h-16 items-center justify-between gap-4 md:grid md:grid-cols-[1fr_auto_1fr]">
        <div className="flex items-center gap-1">
          <Dialog>
            <DialogTrigger
              aria-label="Open menu"
              className={buttonClass({ variant: "ghost", size: "icon", className: "-ms-2 md:hidden" })}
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
            </DialogContent>
          </Dialog>
          <a href={logoHref} className="text-foreground">
            {logo}
          </a>
        </div>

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

        <div data-slot="navbar-actions" className="-me-2 flex items-center justify-self-end">
          {actions.map((action) => (
            <a
              key={action.href}
              href={action.href}
              aria-label={action.count ? `${action.label} (${action.count})` : action.label}
              className={buttonClass({ variant: "ghost", size: "icon", className: "relative [&_svg]:size-5" })}
            >
              {action.icon}
              {action.count ? (
                <span
                  aria-hidden="true"
                  className="absolute end-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-none font-medium text-primary-foreground"
                >
                  {action.count}
                </span>
              ) : null}
            </a>
          ))}
          {children}
        </div>
      </Container>
    </header>
  );
}
