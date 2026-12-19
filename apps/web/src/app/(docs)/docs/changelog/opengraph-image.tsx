import { ogImageSize, renderOgImage } from "~/lib/og";

export const alt = "tenso/ui changelog";
export const size = ogImageSize;
export const contentType = "image/png";

export default function Image() {
  return renderOgImage({
    title: "Changelog",
    description: "What changed in each release of the CLI and the registry.",
    section: "Changelog",
  });
}
