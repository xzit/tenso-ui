import * as React from "react";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { IconBox } from "@/components/ui/icon-box";
import { Media, type MediaSource } from "@/components/ui/media";
import { cn } from "@/lib/utils";

export interface FeatureRow {
  /** Small label above the heading. */
  eyebrow?: string;
  /** Heading of the row. */
  title: string;
  /** Text under the heading. */
  description: string;
  /** Short list under the text. */
  points?: string[];
  /** Link with a `label` and an `href`. Shown after the text. */
  link?: { label: string; href: string };
  /** Image or other media next to the text: `{ src, alt }`, or an element of your own. Shows a placeholder when left out. */
  media?: MediaSource;
}

export interface Features2Props {
  /** Icon inside the colored circle before each point. Shows a check mark when left out. Pass your own SVG or icon component, or `null` for none. */
  pointIcon?: React.ReactNode;
  /** Rows of text and media; every other row puts the media first. Each row is described below. Shows sample rows when left out. */
  rows?: FeatureRow[];
  /** Classes added to the section. */
  className?: string;
}

const sampleRows: FeatureRow[] = Array.from({ length: 2 }, () => ({
  eyebrow: "Tagline",
  title: "Medium length section heading goes here",
  description:
    "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse varius enim in eros elementum tristique. Duis cursus, mi quis viverra ornare.",
  points: ["Short point about the feature", "Short point about the feature", "Short point about the feature"],
  link: { label: "Learn more", href: "#" },
}));

const defaultPointIcon = (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="size-3"
  >
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

export function Features2({ pointIcon = defaultPointIcon, rows = sampleRows, className }: Features2Props) {
  return (
    <section data-slot="features" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container className="flex flex-col gap-16 md:gap-24">
        {rows.map((row, i) => (
          <div key={`${row.title}-${i}`} className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
            <div className={cn("flex flex-col items-start gap-5", i % 2 === 1 && "md:order-2")}>
              {row.eyebrow && <p className="text-sm font-medium text-muted-foreground">{row.eyebrow}</p>}
              <Heading className="text-balance">{row.title}</Heading>
              <p className="text-muted-foreground">{row.description}</p>
              {row.points && row.points.length > 0 && (
                <ul className="flex flex-col gap-3">
                  {row.points.map((point, j) => (
                    <li key={`${point}-${j}`} className="flex items-start gap-3 text-foreground">
                      {pointIcon && (
                        <IconBox aria-hidden="true" variant="solid" size="xs" shape="circle" className="mt-0.5">
                          {pointIcon}
                        </IconBox>
                      )}
                      {point}
                    </li>
                  ))}
                </ul>
              )}
              {row.link && (
                <ButtonLink href={row.link.href} variant="outline">
                  {row.link.label}
                </ButtonLink>
              )}
            </div>
            <Media source={row.media} className="aspect-4/3" />
          </div>
        ))}
      </Container>
    </section>
  );
}
