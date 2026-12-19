import { ogImageSize, renderOgImage } from "~/lib/og";

export const alt = "tenso/ui themes";
export const size = ogImageSize;
export const contentType = "image/png";

export default function Image() {
  return renderOgImage({
    title: "Themes",
    description: "Pick colors, fonts and radius, preview them on real blocks, apply with one command.",
  });
}
