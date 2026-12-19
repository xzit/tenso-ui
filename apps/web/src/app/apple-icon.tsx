import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home screen icon for iOS, which ignores SVG favicons: the white brand mark on a black tile, like the favicon. */
export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        height: "100%",
        background: "#0a0a0a",
      }}
    >
      <svg width="104" height="104" viewBox="0 0 8 8" fill="#fafafa" fillRule="evenodd" clipRule="evenodd">
        <path d="M5.414 5 2.421 7.993H1.007V6.579L2.586 5H0V3h8v2H5.414ZM8 0v1L7 2H0V0h8Z" />
      </svg>
    </div>,
    size,
  );
}
