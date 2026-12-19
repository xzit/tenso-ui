import * as React from "react";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Placeholder } from "@/components/ui/placeholder";
import { cn } from "@/lib/utils";

const spanClasses = {
  wide: "col-span-2",
  tall: "row-span-2",
  large: "col-span-2 row-span-2",
};

export interface GridTile {
  /** Image of the tile. It fills the tile, so give it `size-full object-cover`. Shows a placeholder when left out. */
  image?: React.ReactNode;
  /** Text over the bottom of the tile, also read as the image's caption. */
  caption?: string;
  /** Makes the tile larger: `wide` takes two columns, `tall` two rows and `large` both. Tiles without it take one cell. */
  span?: keyof typeof spanClasses;
  /** Makes the tile a link. */
  href?: string;
}

export interface Grid3Props {
  /** Heading of the section. Shows sample text when left out. */
  title?: string;
  /** Text under the heading. Shows sample text when left out. */
  description?: string;
  /** Image tiles in a mosaic, such as a gallery or a portfolio. Each tile is described below. Shows seven sample tiles when left out. */
  tiles?: GridTile[];
  /** Classes added to the section. */
  className?: string;
}

const sampleTiles: GridTile[] = [
  { caption: "Caption one", span: "large" },
  { caption: "Caption two" },
  { caption: "Caption three", span: "tall" },
  { caption: "Caption four" },
  { caption: "Caption five", span: "wide" },
  { caption: "Caption six" },
  { caption: "Caption seven" },
];

export function Grid3({
  title = "Selected work",
  description = "A look at recent projects, events and places.",
  tiles = sampleTiles,
  className,
}: Grid3Props) {
  return (
    <section data-slot="grid" className={cn("w-full bg-background py-16 md:py-24", className)}>
      <Container>
        <div className="flex max-w-2xl flex-col gap-4">
          <Heading className="text-balance">{title}</Heading>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        <ul className="mt-12 grid auto-rows-[10rem] grid-flow-dense grid-cols-2 gap-4 md:auto-rows-[12rem] md:grid-cols-4">
          {tiles.map((tile, index) => {
            const figure = (
              <figure className="relative size-full overflow-hidden rounded-lg">
                {tile.image ?? <Placeholder className="aspect-auto h-full" />}
                {tile.caption && (
                  <figcaption className="absolute bottom-3 left-3 rounded-md bg-background/85 px-2.5 py-1 text-xs font-medium text-foreground backdrop-blur-sm">
                    {tile.caption}
                  </figcaption>
                )}
              </figure>
            );
            return (
              <li key={tile.caption ?? index} className={cn(tile.span && spanClasses[tile.span])}>
                {tile.href ? (
                  <a
                    href={tile.href}
                    className="block size-full rounded-lg transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {figure}
                  </a>
                ) : (
                  figure
                )}
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
