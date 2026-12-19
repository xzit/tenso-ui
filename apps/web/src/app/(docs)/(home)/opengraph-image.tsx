import { ogImageSize, renderOgImage } from "~/lib/og";

export const alt = "tenso/ui: the ultimate website toolkit, for you and your AI coding agent";
export const size = ogImageSize;
export const contentType = "image/png";

export default function Image() {
  return renderOgImage({
    title: "The ultimate website toolkit, for you and your AI coding agent",
    description: "Open-source blocks and themes for websites you own.",
  });
}
