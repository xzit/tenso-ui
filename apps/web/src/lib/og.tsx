import { ImageResponse } from "next/og";

/** Size every Open Graph image uses: the 1.91:1 ratio that X, LinkedIn and Slack crop to. */
export const ogImageSize = { width: 1200, height: 630 };

const ink = "#0a0a0a";
const muted = "#737373";
const line = "#d4d4d4";
const paper = "#fafafa";

type OgImageProps = {
  title: string;
  description?: string;
  /** Small label at the top right, such as "Docs" or "Changelog". */
  section?: string;
};

/**
 * Renders the shared tenso/ui card: brand mark, title and description on the left,
 * a dashed wireframe page on the right. Satori only supports flexbox, so every box
 * with more than one child sets `display: flex`.
 */
export function renderOgImage({ title, description, section }: OgImageProps) {
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", background: paper, color: ink, padding: 64 }}>
      <div
        style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1, paddingRight: 48 }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 32, fontWeight: 600 }}>
          <svg width="40" height="40" viewBox="0 0 8 8" fill={ink} fillRule="evenodd" clipRule="evenodd">
            <path d="M5.414 5 2.421 7.993H1.007V6.579L2.586 5H0V3h8v2H5.414ZM8 0v1L7 2H0V0h8Z" />
          </svg>
          tenso/ui
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: title.length > 28 ? 60 : 76, fontWeight: 700, letterSpacing: -2, lineHeight: 1.05 }}>
            {title}
          </div>
          {description && (
            <div style={{ fontSize: 30, color: muted, lineHeight: 1.35, maxWidth: 640 }}>{description}</div>
          )}
        </div>
        <div style={{ display: "flex", fontSize: 24, color: muted }}>ui.tenso.co</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", width: 340, gap: 24 }}>
        <div
          style={{
            display: "flex",
            height: 28,
            fontSize: 22,
            color: muted,
            textTransform: "uppercase",
            letterSpacing: 3,
          }}
        >
          {section ?? ""}
        </div>
        <Wireframe />
      </div>
    </div>,
    ogImageSize,
  );
}

/** A dashed page outline: navbar, hero, three feature cards. Echoes the wireframe-first blocks. */
function Wireframe() {
  const dashed = `3px dashed ${line}`;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 16,
        width: 340,
        flex: 1,
        border: dashed,
        borderRadius: 16,
        padding: 20,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", height: 24 }}>
        <div style={{ display: "flex", width: 72, background: line, borderRadius: 6 }} />
        <div style={{ display: "flex", width: 120, background: line, borderRadius: 6 }} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "center", padding: "24px 0" }}>
        <div style={{ display: "flex", width: 220, height: 22, background: ink, borderRadius: 6 }} />
        <div style={{ display: "flex", width: 180, height: 14, background: line, borderRadius: 6 }} />
        <div
          style={{ display: "flex", width: 96, height: 30, border: `3px solid ${ink}`, borderRadius: 8, marginTop: 8 }}
        />
      </div>
      <div style={{ display: "flex", gap: 12, flex: 1 }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ display: "flex", flex: 1, border: dashed, borderRadius: 10 }} />
        ))}
      </div>
    </div>
  );
}
