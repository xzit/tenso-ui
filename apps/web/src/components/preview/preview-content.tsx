import type { ComponentType } from "react";

/**
 * Body of a /preview page. `data-preview-root` fills the frame and centers the content
 * when the URL has `?center` (the docs Preview tab); `data-preview-content` is what the
 * frame measures. See preview.css and components/preview/theme-bridge.tsx.
 */
export function PreviewContent({
  component: Component,
  kind,
}: {
  component: ComponentType;
  kind: "primitive" | "block";
}) {
  return (
    <div data-preview-root>
      <div data-preview-content>
        {kind === "block" ? (
          <Component />
        ) : (
          <div className="mx-auto w-full max-w-2xl p-8">
            <Component />
          </div>
        )}
      </div>
    </div>
  );
}
