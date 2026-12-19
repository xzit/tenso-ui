"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  blockKeys,
  isPreviewMessage,
  PREVIEW_SOURCE,
  postReady,
  type BlockRect,
  type BlockRectsMessage,
} from "~/lib/preview-protocol";
import { previews } from "~/previews";

function blocksFromSearch(search: string): string[] {
  const value = new URLSearchParams(search).get("blocks");
  return value ? value.split(",").filter(Boolean) : [];
}

/**
 * A whole page in one frame: the blocks named in `?blocks=a,b` and, after that, in
 * `blocks` messages from the parent, so reordering never reloads the frame. It reports
 * where each block sits, so the parent can outline and scroll to one.
 */
export function BlocksPreview() {
  const [blocks, setBlocks] = useState<string[] | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setBlocks(blocksFromSearch(location.search));
    function onMessage(event: MessageEvent) {
      if (event.origin !== location.origin || event.source !== window.parent) return;
      if (isPreviewMessage(event.data) && event.data.type === "blocks") setBlocks(event.data.blocks);
    }
    window.addEventListener("message", onMessage);
    postReady();
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content || window.parent === window) return;
    let last = "";
    const report = () => {
      const rects: BlockRect[] = Array.from(content.children, (child) => {
        const element = child as HTMLElement;
        return { top: element.offsetTop, height: element.offsetHeight };
      });
      const key = JSON.stringify(rects);
      if (key === last) return;
      last = key;
      const message: BlockRectsMessage = { source: PREVIEW_SOURCE, type: "block-rects", rects };
      window.parent.postMessage(message, location.origin);
    };
    const observer = new ResizeObserver(report);
    observer.observe(content);
    for (const child of Array.from(content.children)) observer.observe(child);
    report();
    return () => observer.disconnect();
  }, [blocks]);

  const list = blocks ?? [];
  const keys = blockKeys(list);
  return (
    <div data-preview-root>
      <div data-preview-content ref={contentRef} className="relative">
        {list.map((name, index) => {
          const preview = previews[name];
          const Component = preview?.kind === "block" ? preview.component : undefined;
          // An unknown name keeps its slot, so indexes still match the parent's list.
          return <div key={keys[index]}>{Component && <Component />}</div>;
        })}
      </div>
    </div>
  );
}
