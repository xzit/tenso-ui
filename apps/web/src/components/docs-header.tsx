"use client";

import { buttonVariants } from "@fumadocs/base-ui/components/ui/button";
import { useNotebookLayout } from "@fumadocs/base-ui/layouts/notebook";
import { LinkItem, type LinkItemType } from "@fumadocs/base-ui/layouts/shared";
import { PanelLeft } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { SECTION_LINKS } from "~/lib/layout.shared";

/**
 * Header for the docs (Notebook layout with `nav.mode: "top"`).
 *
 * It mirrors the Home layout header so both bars look the same: title and links on the
 * left, then search, theme switch and icon links (GitHub) on the right. The link of the
 * current docs section (Documentation, Blocks or Primitives) is marked. The layout tabs are
 * the same three sections, so they stay in the sidebar and are not repeated here. It keeps the
 * Notebook header's grid placement and sticky offsets so the sidebar and TOC still line up,
 * and adds the button that opens the sidebar drawer on small screens.
 */
export function DocsHeader({ className, ...props }: ComponentProps<"header">) {
  const { slots, navItems } = useNotebookLayout();
  const pathname = usePathname();
  const mainItems = navItems.filter((item) => !isSecondary(item));
  const secondaryItems = navItems.filter(isSecondary);
  const currentSection = sectionOf(pathname);

  return (
    <header
      id="nd-subnav"
      {...props}
      className={cn(
        // Notebook placement: header grid area, below an optional banner, sets the header height.
        "sticky top-(--fd-docs-row-1) z-10 [grid-area:header] layout:[--fd-header-height:--spacing(14)]",
        // Home look: blurred background and a bottom border that spans the whole viewport.
        "before:absolute before:inset-y-0 before:left-1/2 before:-z-10 before:w-screen before:-translate-x-1/2 before:border-b before:bg-fd-background/80 before:backdrop-blur-lg",
        className,
      )}
    >
      <div className="flex h-14 w-full items-center px-4">
        {slots.navTitle && <slots.navTitle className="inline-flex items-center gap-2.5 font-semibold" />}
        <ul className="flex flex-row items-center gap-2 px-6 max-sm:hidden">
          {mainItems.map((item, i) => (
            <li key={i}>
              <NavLink
                item={item}
                className="text-sm"
                active={
                  "url" in item && SECTION_LINKS.some((link) => link.url === item.url)
                    ? currentSection?.url === item.url
                    : undefined
                }
              />
            </li>
          ))}
        </ul>
        <div className="flex flex-1 flex-row items-center justify-end gap-1.5 max-lg:hidden">
          {slots.searchTrigger && (
            <slots.searchTrigger.full hideIfDisabled className="w-full max-w-[240px] rounded-full ps-2.5" />
          )}
          {slots.themeSwitch && <slots.themeSwitch />}
          <ul className="flex flex-row items-center gap-2 empty:hidden">
            {secondaryItems.map((item, i) => (
              <li key={i} className={cn(item.type === "icon" && "-mx-1 first:ms-0 last:me-0")}>
                <NavLink item={item} />
              </li>
            ))}
          </ul>
        </div>
        <div className="ms-auto -me-1.5 flex flex-row items-center lg:hidden">
          {slots.searchTrigger && <slots.searchTrigger.sm hideIfDisabled className="p-2" />}
          {/* Between md and lg the sidebar is inline and has no theme switch, so keep it here. */}
          {slots.themeSwitch && <slots.themeSwitch className="ms-1.5 max-md:hidden" />}
          {slots.sidebar && (
            <slots.sidebar.trigger
              aria-label="Open sidebar"
              className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "md:hidden")}
            >
              <PanelLeft />
            </slots.sidebar.trigger>
          )}
        </div>
      </div>
    </header>
  );
}

/** Same classes as the Home layout's nav items. */
const itemClasses = {
  main: "inline-flex items-center gap-1 p-2 text-fd-muted-foreground transition-colors hover:text-fd-accent-foreground data-[active=true]:text-fd-primary [&_svg]:size-4",
  button: buttonVariants({ variant: "secondary", className: "gap-1.5 [&_svg]:size-4" }),
  icon: buttonVariants({ variant: "ghost", size: "icon" }),
};

/** The docs section whose prefix is the longest match for the path. */
function sectionOf(pathname: string) {
  return SECTION_LINKS.filter((link) => pathname === link.prefix || pathname.startsWith(`${link.prefix}/`)).sort(
    (a, b) => b.prefix.length - a.prefix.length,
  )[0];
}

function NavLink({ item, className, active }: { item: LinkItemType; className?: string; active?: boolean }) {
  if (item.type === "custom") return item.children;
  if (item.type === "menu") return null;
  const type = item.type ?? "main";
  if (active !== undefined && "url" in item) {
    return (
      <Link href={item.url} data-active={active} className={cn(itemClasses[type], className)}>
        {"text" in item ? item.text : null}
      </Link>
    );
  }
  return (
    <LinkItem
      item={item}
      aria-label={item.type === "icon" ? item.label : undefined}
      className={cn(itemClasses[type], className)}
    >
      {item.type === "icon" ? item.icon : item.text}
    </LinkItem>
  );
}

function isSecondary(item: LinkItemType): boolean {
  if ("secondary" in item && item.secondary != null) return item.secondary;
  return item.type === "icon";
}
