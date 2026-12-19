import { ogImageSize, renderOgImage } from "~/lib/og";

export const alt = "tenso/ui builder";
export const size = ogImageSize;
export const contentType = "image/png";

export default function Image() {
  return renderOgImage({
    title: "Builder",
    description: "Put pages together from blocks and get one command to add them to your project.",
  });
}
